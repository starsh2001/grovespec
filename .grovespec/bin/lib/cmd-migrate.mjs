// migrate — move a project's records to the shape a newer runtime reads. One named
// migration per change of shape, each run once and committed apart from any step.
//
//   migrate changelog   (v0.28.0) every Task's `## Change Log` entries move to a file of
//                       their own, <paths.tasks>/changelog/TASK-N.md; the section keeps
//                       one link line. Every step and every cold reviewer reads the Task
//                       whole, and the history had grown to 35-60% of it.
//   migrate issues      (redesign phase 1) every unchecked `- [ ]` item in findings.md ·
//                       restructuring.md · requests.md becomes an issue file under
//                       <paths.issues>/; the old line reads `- [x] … → ISSUE-N`, so the old
//                       files stay as closed history. One backlog, in the board's format.
//
// The one reader the anchors use (source-evidence changeLogOf) decides everything: which
// lines are link lines, what the entries are, and the order the two places read in — a
// section with no link is the older history and goes first, whatever a step already wrote
// to the file follows; a section that links its file has moved, and an entry left beside
// the link goes at the file's end. The move takes out exactly the reader's link lines and
// keeps every other line: a section with entries moves verbatim into the file; one the
// reader sees nothing in (an old template comment) keeps its lines where they are and
// gains the link. Before anything is written each node's move is proved twice over —
// read back, its Change Log is exactly those blocks in that order (so a sealed
// `Change Log:n` names the same block, with the same text), and every non-blank line of
// the old section and of the old file is still there, in order. One node that fails stops
// the whole run before a byte is written. (Three external review rounds found the move
// dropping history: fenced history, decided by a second reader; quoted and indented
// examples, decided after flattening; a comment after the link, decided on the
// comment-blanked line. A proof over the reader's own output passed the second, and one
// trusting the reader's link decision passed the third — so the line-level half decides
// for itself which lines may go.)
import { mkdirSync } from 'node:fs'
import { topValue } from './core.mjs'
import { writeAtomic, issueSection } from './project.mjs'
import { allocateIssueIds, createIssueFile, issueText, ISSUE_SEVERITIES } from './cmd-issue.mjs'
import { git, porcelainPaths, repoState, showPrefix, gitFailure } from './git.mjs'
import { stepMark } from './cmd-claim.mjs'
import { LINK_LINE, SourceEvidenceError, changeLogOf } from './source-evidence.mjs'

const say = s => process.stdout.write(s + '\n')

export function cmdMigrate (P, what) {
  if (what === 'issues') return migrateIssues(P)
  if (what !== 'changelog') { say('usage: grovespec migrate changelog|issues'); return 2 }
  const stop = refusal(P, {
    nothing: 'nothing was moved',
    covers: 'moving the Change Logs now',
    files: 'the Task files',
    dirtyAt: `under ${P.tasksDir}/`,
    scope: [`${P.tasksDir.slice(P.root.length + 1)}/`]
  })
  if (stop !== null) return stop
  return migrateChangelog(P)
}

// The pre-refusals every migration shares — between steps, no seal awaiting its decision,
// the files it rewrites committed (so the move is a commit of its own). null = go on.
// `scope`: project-relative paths; one ending in '/' is a directory.
function refusal (P, { nothing, covers, files, dirtyAt, scope }) {
  // Between steps only: a step mid-way may be writing these very files.
  const mark = stepMark(P.root)
  if (mark !== null) {
    say(`a step is running in this checkout (${mark.step} ${mark.node}, since ${mark.since}) — migrate between steps; ${nothing}`)
    return 2
  }
  // A seal awaiting its decision binds files this move rewrites: another node's Task is
  // part of a result seal's project input, and a sketch's whole text is tree evidence.
  const pending = P.reviewFiles().filter(f => {
    const t = P.read(f) ?? ''
    return topValue(t, 'status') === 'passed' && topValue(t, 'approved_by') === 'pending'
  })
  if (pending.length) {
    say(`a sealed gate awaits its decision (${pending.map(f => f.slice(f.lastIndexOf('/') + 1)).join(', ')}) — ${covers} would change what that seal covers; decide it first (approve), then migrate; ${nothing}`)
    return 2
  }
  // The move is one commit of its own; mixed into uncommitted edits of its files it is not.
  const rs = repoState(P.root)
  if (rs === 'broken') { say(`git did not answer (${gitFailure()}) — ${nothing}`); return 2 }
  if (rs === 'repo') {
    const prefix = showPrefix(P.root)
    const st = git(P.root, ['status', '--porcelain', '--untracked-files=all'])
    if (prefix === null || !st.ok) { say(`git status failed — whether ${files} are clean is unread; ${nothing}`); return 2 }
    const hit = p => scope.some(s => s.endsWith('/') ? p.startsWith(`${prefix}${s}`) : p === `${prefix}${s}`)
    const dirty = st.out.split('\n').filter(Boolean).filter(l => porcelainPaths(l).some(hit))
    if (dirty.length) {
      say(`uncommitted changes ${dirtyAt} — commit or set them aside first, so the move is a commit of its own; ${nothing}:`)
      for (const l of dirty.slice(0, 10)) say(`  ${l}`)
      return 2
    }
  }
  return null
}

function migrateChangelog (P) {
  const writes = []
  const moved = []
  const linkedOnly = []
  const refused = []
  for (const f of P.taskFiles()) {
    const tid = P.tidOf(f)
    const text = P.read(f) ?? ''
    const logPath = P.changelogPath(tid)
    const logText = P.read(logPath)
    let before
    try { before = changeLogOf(text, f, logText, logPath) } catch (e) {
      if (!(e instanceof SourceEvidenceError)) throw e
      refused.push(`${tid}: its Change Log cannot be read (${e.message})`)
      continue
    }
    if (before.body === null) { refused.push(`${tid}: no '## Change Log' heading the move can find`); continue }
    if (before.links.length === 1 && before.links[0] === tid && before.entries.length === 0) continue   // already moved
    const out = splitOut(text, tid, logText, before)
    const want = before.linked ? before.filed.concat(before.entries) : before.entries.concat(before.filed)
    if (!proved(out, f, logText, logPath, tid, want, before.oldSection)) {
      refused.push(`${tid}: read back after the move, its Change Log would not be the same entries in the same order with every line kept`)
      continue
    }
    writes.push({ f, tid, ...out })
    const n = want.length - before.filed.length
    if (n) moved.push(`${tid} (${n})`)
    else linkedOnly.push(tid)
  }
  if (refused.length) {
    say('the move would not keep every entry where its anchors read it — nothing was moved; fix these by hand (move each entry into the file, keep the order), then re-run:')
    for (const r of refused) say(`  ${r}`)
    return 2
  }
  if (!writes.length) {
    say(`nothing to move — every Task's Change Log is already in its own file under ${P.changelogDir()}/, each section a link to it`)
    return 0
  }

  mkdirSync(P.changelogDir(), { recursive: true })
  for (const w of writes) {
    if (w.log !== null) writeAtomic(P.changelogPath(w.tid), w.log)
    writeAtomic(w.f, w.task)
  }
  P.forget()
  if (moved.length) {
    say(`moved the Change Log of ${moved.length} node(s) into ${P.changelogDir()}/ — each Task keeps one link line in its place (the count is blocks, as the anchors number them):`)
    say(`  ${moved.join(' · ')}`)
  }
  if (linkedOnly.length) say(`linked ${linkedOnly.length} Task(s) whose section held no entries to their file (written by a later entry, or already there): ${linkedOnly.join(' · ')}`)
  say(`commit them as one change, apart from any step: migrate: Change Log moved to ${P.changelogDir().slice(P.root.length + 1)}/ (GroveSpec v0.28.0)`)
  return 0
}

// ===================== migrate issues =====================
// Every unchecked line the backlog count sees becomes one issue, and the line itself reads
// `- [x] … → ISSUE-N`. What each legacy file means:
//   findings      — section Bugs → bug; Duplications · Doc ↔ code → improvement; Source survey
//   restructuring — improvement; Source survey
//   requests      — improvement; Source request, its date kept
// A leading `[high]`-style tag gives the severity, else medium. Proved before a byte is
// written: each rewritten file differs from the old one only on the converted lines and
// holds no unchecked item; each issue reads back with the fields it was given.
const UNCHECKED = /^([ \t]*- )\[ \]([ \t]?)(.*?)(\r?)$/
const TAG = new RegExp(`^\\[(${ISSUE_SEVERITIES.join('|')})\\][ \\t]*`, 'i')
const DATE = /^([0-9]{4}-[0-9]{2}-[0-9]{2})[ \t]*(?:[—:-][ \t]*)?/

function migrateIssues (P) {
  const rel = p => p.slice(P.root.length + 1)
  const legacy = [['findings', P.findingsPath], ['restructuring', P.restructuringPath], ['requests', P.requestsPath]]
  const stop = refusal(P, {
    nothing: 'nothing was written',
    covers: 'converting the backlog now',
    files: 'the backlog files',
    dirtyAt: 'to the backlog files or the issues',
    scope: [...legacy.map(([, p]) => rel(p)), `${rel(P.issuesDir)}/`]
  })
  if (stop !== null) return stop

  const files = []
  const refused = []
  for (const [kind, path] of legacy) {
    const text = P.read(path)
    if (text === null) continue
    const lines = text.split('\n')
    const items = []
    let section = ''
    lines.forEach((raw, i) => {
      const l = i === 0 ? raw.replace(/^﻿/, '') : raw
      const h = /^##[ \t]+(.*?)[ \t]*\r?$/.exec(l)
      if (h) { section = h[1]; return }
      const m = UNCHECKED.exec(l)
      if (m === null) return
      const said = m[3].trim()
      if (said === '') { refused.push(`${path}:${i + 1}: an empty item — write what it is, or delete it`); return }
      let rest = said
      const tag = TAG.exec(rest)
      if (tag) rest = rest.slice(tag[0].length)
      const date = kind === 'requests' ? DATE.exec(rest) : null
      if (date) rest = rest.slice(date[0].length)
      if (rest.trim() === '') rest = said
      const where = kind === 'findings' && section !== '' ? `${rel(path)} § ${section}` : rel(path)
      items.push({
        i,
        head: m[1],
        gap: m[2],
        said,
        cr: m[4],
        title: rest.length > 100 ? `${rest.slice(0, 100).replace(/\s+\S*$/, '')}…` : rest,
        description: said,
        severity: tag ? tag[1].toLowerCase() : 'medium',
        type: kind === 'findings' && /bug/i.test(section) ? 'bug' : 'improvement',
        source: kind === 'requests' ? `request — ${date ? `${date[1]} · ` : ''}${where}` : `survey — ${where}`,
        nodes: [...new Set(said.match(/\bTASK-[0-9]+\b/g) ?? [])]
      })
    })
    if (items.length) files.push({ path, text, lines, items })
  }
  if (refused.length) {
    say('some backlog lines cannot become an issue — nothing was written; fix these by hand, then re-run:')
    for (const r of refused) say(`  ${r}`)
    return 2
  }
  const total = files.reduce((n, f) => n + f.items.length, 0)
  if (total === 0) {
    say(`nothing to convert — no unchecked item is left in ${legacy.map(([, p]) => rel(p)).join(' · ')}; the backlog is the issue files under ${P.issuesDir}/`)
    return 0
  }

  // Render for a set of ids, then prove it. Proved once on placeholders before any id is
  // issued (a refusal burns nothing), and again on the real ids before anything is written.
  const render = ids => {
    let k = 0
    return files.map(f => {
      const lines = [...f.lines]
      const issues = f.items.map(it => {
        const id = ids[k++]
        lines[it.i] = `${it.i === 0 && f.lines[0].startsWith('﻿') ? '﻿' : ''}${it.head}[x]${it.gap}${it.said} → ${id}${it.cr}`
        return { id, it, text: issueText(it) }
      })
      return { path: f.path, before: f, text: lines.join('\n'), issues }
    })
  }
  const proof = out => out.every(o => {
    const now = o.text.split('\n')
    if (now.length !== o.before.lines.length) return false
    const changed = new Set(o.issues.map(x => x.it.i))
    if (!now.every((l, i) => changed.has(i) ? l.endsWith(`${o.before.items.find(it => it.i === i).said} → ${o.issues.find(x => x.it.i === i).id}${o.before.items.find(it => it.i === i).cr}`) : l === o.before.lines[i])) return false
    if (now.some(l => /^(﻿)?[ \t]*- \[ \]/.test(l))) return false
    return o.issues.every(({ it, text }) =>
      issueSection(text, 'Status', true) === 'Open' && issueSection(text, 'Severity') === it.severity &&
      issueSection(text, 'Type') === it.type && issueSection(text, 'Source') === it.source &&
      issueSection(text, 'Description') === it.said && text.startsWith(`# ${it.title}\n`))
  })
  if (!proof(render(Array.from({ length: total }, (_, n) => `ISSUE-0${n}`)))) {
    say('the conversion would not keep every backlog line as it was, with only its box ticked and its issue named — nothing was written')
    return 2
  }
  const got = allocateIssueIds(P, total)
  if (got.refused) { say(`cannot issue ids — ${got.refused}; nothing was written`); return 2 }
  const out = render(got.ids)
  if (!proof(out)) { say('the conversion did not prove out on the issued ids — nothing was written'); return 2 }
  const taken = out.flatMap(o => o.issues).map(x => `${P.issuesDir}/${x.id}.md`).filter(p => P.read(p) !== null)
  if (taken.length) { say(`already present: ${taken.join(' · ')} — another writer took these ids; nothing was written (re-run)`); return 2 }

  mkdirSync(P.issuesDir, { recursive: true })
  for (const o of out) {
    for (const x of o.issues) {
      if (createIssueFile(`${P.issuesDir}/${x.id}.md`, x.text) === 'exists') {
        say(`${P.issuesDir}/${x.id}.md appeared while converting — stopped before rewriting ${o.path}; the issue files written so far stay (the old lines are still unchecked: delete those issues, then re-run)`)
        return 2
      }
    }
  }
  for (const o of out) writeAtomic(o.path, o.text)
  P.forget()
  say(`converted ${total} backlog item(s) into issues under ${P.issuesDir}/:`)
  for (const o of out) say(`  ${o.path}: ${o.issues.map(x => x.id).join(' · ')}`)
  say('each old line now reads `- [x] … → ISSUE-N` — the old files stay as closed history')
  say(`commit them as one change, apart from any step: migrate: backlog moved to ${rel(P.issuesDir)}/`)
  return 0
}

const nonBlank = lines => lines.map(l => l.replace(/\r$/, '')).filter(l => l.trim() !== '')
const keeps = (wanted, got) => {           // every line of `wanted`, in order, inside `got`
  let at = 0
  for (const line of got) if (at < wanted.length && line === wanted[at]) at++
  return at === wanted.length
}

// The move's own proof, over what would be written: the reader's blocks are exactly
// `want` with the section left as one correct link, and no line of the old section or the
// old file went missing. Which lines may go is decided here again, on the raw text alone —
// a line exactly the link shape, nothing else — never by asking the reader that chose
// them: a proof that trusted the reader's link decision passed a comment the reader had
// blanked and the move had dropped (external review r3, P0).
function proved (out, f, logText, logPath, tid, want, oldSection) {
  let after
  try { after = changeLogOf(out.task, f, out.log ?? logText, logPath) } catch (e) {
    if (!(e instanceof SourceEvidenceError)) throw e
    return false
  }
  if (after.body === null || after.entries.length !== 0 || after.links.length !== 1 || after.links[0] !== tid) return false
  if (JSON.stringify(after.resolved) !== JSON.stringify(want)) return false
  const mayGo = line => LINK_LINE.test(line.replace(/\r$/, ''))
  const sectionNow = out.task.split('\n').slice(after.body.start, after.body.end).filter(line => !mayGo(line))
  const fileNow = out.log ?? logText
  const fileLines = fileNow === null ? [] : nonBlank(fileBody(fileNow))
  return keeps(nonBlank(oldSection).filter(line => !mayGo(line)), nonBlank(sectionNow).concat(fileLines)) &&
    keeps(logText === null ? [] : nonBlank(fileBody(logText)), fileLines)
}

// The section's raw lines without the reader's link lines — every other line kept — and
// the file's body under its title, joined in the reader's order; the section keeps its
// heading and the link line. Line endings follow the Task file's own. A section the reader
// sees no entries in keeps its lines (an old template comment) in place, link appended,
// and the file is left as it is — log: null = do not write it.
function splitOut (text, tid, logText, before) {
  const crlf = text.includes('\r\n')
  const eol = crlf ? '\r\n' : '\n'
  const cr = crlf ? '\r' : ''
  const raw = text.split('\n')
  const { start, end } = before.body
  const link = `- [changelog/${tid}.md](changelog/${tid}.md)${cr}`
  const rest = []
  for (let i = start; i < end; i++) if (!before.linkAt.includes(i)) rest.push(raw[i].replace(/\r$/, ''))
  before.oldSection = raw.slice(start, end)
  // The reader's lines stop before a final newline, the raw split does not: the section
  // runs to the file's end when nothing but that newline follows it.
  const atEnd = raw.slice(end).every(l => l.replace(/\r$/, '') === '')
  const tail = atEnd ? [''] : [cr, ...raw.slice(end)]
  if (!before.entries.length) {
    const stay = trim(rest).map(l => l + cr)
    return { log: null, task: [...raw.slice(0, start), ...stay, link, ...tail].join('\n') }
  }
  const section = trim(rest)
  const filed = logText === null ? [] : trim(fileBody(logText))
  const parts = (before.linked ? [filed, section] : [section, filed]).filter(p => p.length)
  // Two lists simply continue; anything else gets a blank line between, so no block runs
  // into the next (a paragraph line after an item would read as that item's continuation).
  const item = l => /^[ \t]*(?:[-+*]|\d+[.)])[ \t]/.test(l ?? '')
  const joined = parts.flatMap((p, i) => i && !(item(parts[i - 1].at(-1)) && item(p[0])) ? ['', ...p] : p)
  return {
    log: `# ${tid} · Change Log${eol}${eol}${joined.join(eol)}${eol}`,
    task: [...raw.slice(0, start), link, ...tail].join('\n')
  }
}

// A Change Log file's body: everything under its `# TASK-N · Change Log` title.
function fileBody (text) {
  const lines = text.replace(/^﻿/, '').split('\n').map(l => l.replace(/\r$/, ''))
  const first = lines.findIndex(l => l.trim() !== '')
  if (first !== -1 && /^#[ \t]/.test(lines[first])) lines.splice(0, first + 1)
  return lines
}

function trim (lines) {
  const out = [...lines]
  while (out.length && out[0].trim() === '') out.shift()
  while (out.length && out[out.length - 1].trim() === '') out.pop()
  return out
}
