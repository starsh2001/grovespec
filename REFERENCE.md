# GroveSpec reference

[Getting started](README.md) · [Skills](#the-nine-skills) · [Project files](#artifacts) · [Upgrades](#upgrading-a-project) · [Worktrees](#parallel-worktrees) · [CLI](#cli)

## The nine skills

| Skill | What it does |
|---|---|
| `grovespec-init` | Setup: the fixed interview → config. On existing code it *surveys* the codebase into an all-`built` mapped tree + issues, and runs the survey's **fidelity gate** (is the map accurate to the code?). It records what *is*. |
| `grovespec-plan` | The planning pass. #0: draw out the intent → frozen intent record + brief with its invariants → the whole tree of planned nodes. #N: open issues · hand-edits · new wants → a disposition table you confirm. Both order the milestone's work and make the packages, and plan owns the **tree gate** (cold decomposition check + your approval). |
| `grovespec-package` | Starts one package (its scope confirmed as your disposition says), writes each member's spec before any code and shows you the behaviors it will build — a recommendation for each, your planning document first — then builds it: tests first, code per node, one test run — and reviews it in the same session. |
| `grovespec-review` | The package's end gate: tests mapped to the AC, then a cold review of the package's diff only. A clean pass is sealed and taken on the record, which closes the package. |
| `grovespec-fix` | Closes the review's must-fix items one at a time, each confirmed cold, then hands back to review. |
| `grovespec-revise` | Changes what is built: a behavior change becomes a one-work package, a structural change re-runs the tree gate, a hotfix is built first and its spec aligned after. |
| `grovespec-retro` | The milestone's closing look: the close run (suite + product, once — a failure becomes a package), then one cross-node review whose findings become issues. |
| `grovespec-release` | Makes a version — in-house, test or service — when you ask: the checks its kind needs since the last one, small fixes in place, bigger work handed back to main, then the version recorded. |
| `grovespec-next` | The driver: runs whichever step is due, once, and stops. |

Ask the agent for `grovespec next` to run one step. A script can stop on `NOTHING_TO_WORK — <reason>`. Ask the agent to explain the reason before continuing.

A machine approval requires a clean review and passing tests tied to the reviewed code. The runtime checks the evidence again at approval and records `approved_by: machine`. Use `status` to find those packages and `ratify` after your own review. Risky decisions and final approval of the spec tree always require your input.

## Artifacts

```
docs/
  brief.md           direction · scope · risks (+ the cross-module invariants every review holds)
  tree.md            the node tree (ids only)
  conventions.md     glossary · common rules · the project's structure
  specs/SPEC-N.md    one node each: refs · Overview · Requirements · Contract · AC · a link to its Change Log
  specs/changelog/   each node's Change Log, a file of its own (SPEC-N.md)
  packages/WP-N.md   one work package each: goal · works · nodes · stage · model
  issues/ISSUE-N.md  the backlog, in a kanban board's issue format
  ref/               the frozen intent records (one per planning pass) + a location map that always points at current truth
.grovespec/
  config.yaml         paths · dispositions · review settings · language
  schema              the format contract (machine SoT; FORMATS.md mirrors it)
  templates/          fill-in templates + FORMATS.md (the parser contract)
  bin/grovespec.mjs   CLI for inspecting the project and recording decisions
  VERSION             the runtime bundle version — compare an install against this repo
```

**Headers and field names are fixed (English) — the parser contract. The content is written in your project's language** (`config.language`, set once at init).

## Upgrading a project

**Keeping installs in sync.** A project carries a *copy* of the skills + `.grovespec/`, so it can fall behind. `node .grovespec/bin/grovespec.mjs version` prints the installed runtime's version and a content fingerprint; compare it against this repo's. Claude-only, Codex-only and byte-identical dual-host installs produce the same fingerprint; a dual-host install whose skill trees drift is refused as a conflict.

Before changing a format-1 project, use its original runtime to finish work in progress. Read the [1.0 migration notes](CHANGELOG.md) for the prerequisites. Install the matching runtime and skills together, preserving project configuration and records. Run `migrate changelog`, `migrate issues`, `migrate packages` and `migrate specs` in order, committing each change separately. A format-2 project that still uses `paths.tasks` only needs `migrate specs`. Run `validate` after the migration.

## Parallel worktrees

Several worktrees of one repository (`git worktree add`) can each run a GroveSpec session at once. Each uses its own worktree's runtime and ledger, committed on its branch. What they share lives in the repository's git common directory, in one runtime-owned file that is never committed (`<git-common-dir>/grovespec/state.json`):
- **The id floor** — `grovespec id`, `issue add` and `package add` never issue one number to two worktrees, uncommitted ones included.
- **Package claims** — every package step first runs `grovespec claim WP-N <step>`, and `next` in every other worktree skips that package — and any package that names one of its nodes — naming who holds it and how to release it. A claim ends when a person runs `grovespec claim release WP-N` or when its worktree leaves `git worktree list` — never by age.
- **Done marks** — a package closed on a branch is skipped by a worktree whose HEAD lacks that commit, until the merge is taken in; the mark ends when the commit is everywhere, reachable from nowhere, or released.
- **The tree claim** — the tree-wide steps (the tree gate · plan · retro) take one claim, `grovespec claim tree <step>`.

What stays manual: shared ledger files (`tree.md`, package files, `ref/index.md`) merge as text — keep both sides' entries, then run `validate`; when the merged tree's shape or a spec's `refs` no longer match what the tree gate sealed, the repair is `grovespec reopen tree decomposition` + the tree gate, never an edited digest. Every worktree needs a runtime with the capability (`grovespec version` prints `capabilities: parallel-worktrees`).

**Cold-review capacity.** The review and the tree gate need as many concurrent child slots as the selected scale's `reviewers` value in `.grovespec/config.yaml`. For Codex, set `agents.max_concurrent_threads_per_session` to at least that value; GroveSpec stops rather than silently serializing or shrinking a cold wave.

## CLI

Use Node.js 18 or later. Run commands from the project root. To inspect the next step without starting work, run `node .grovespec/bin/grovespec.mjs next`.

- `validate` — format + graph coherence (canonical spec `refs`, duplicate keys, orphans, cycles, package files, the record status each package implies, the path layout rule) and the gate records' shape. Prints an **`examined:`** line before the verdict. Exits non-zero with fixes.
- `status [--json]` — the stage, each node's record status, the packages and their works, **what's waiting on you**, and what's next. `--json` prints the same model for a program (`grovespec-status/v2`).
- `check [SPEC-N|WP-N]` — whether a package (or a node's package) can go now, and why not.
- `next [--auto]` — the single step due now, decided mechanically: the tree gate → a hotfix's alignment → the packages (open ones first, `after` honoured) → the retro → the plan. A package another worktree holds is skipped and named.
- `package [add <model> SPEC-…|start WP-N [--human]|drop WP-N]` — list the packages; make one (plan); the start gate; put one down.
- `test [WP-N|milestone]` — runs `config.review.test`; with a package, records the exit code + log into its result record (`last_test` + `WP-N.test.log`) and hands it to review. `milestone` is the retro's close run.
- `diff WP-N` — the package's **cycle diff, computed**: its members' `SPEC-N:` commits after `start WP-N:`, base → working tree, with the gate records, issues and package files held out. What review reads — never hand-assembled.
- `pin <WP-N|tree>` — the **seal** at a cycle's pass: the reviewed commit; for the tree, its structure, source assignment and what the reviewers read. `approved_by: pending` means a verdict exists but nobody decided.
- `approve <WP-N|tree> [--human]` / `ratify WP-N…` — deciding a sealed gate. `approve` **writes no evidence**: it verifies the seal still covers the current bytes (a machine approval also needs a green `last_test` bound to that code), then closes the package and writes its members `built`. `approve tree` is **human-only**. `ratify` stamps machine-taken packages as yours.
- `reopen tree decomposition|fidelity` — re-arms the tree gate after a structural change; there is no node reopen.
- `files SPEC-N` — which code belongs to a node, derived from its `SPEC-N:` commits (and the `TASK-N:` ones from before 1.0).
- `impact SPEC-N` — the nodes a contract change reaches (`blocked_by`).
- `fresh` — changes to the project that never went through the skills (uncommitted edits, out-of-band commits), and the nodes that own them. A report, not a gate — the next plan aligns them.
- `issue add --type bug|improvement --source <kind> --severity <level> <title…>` — the next `ISSUE-N.md` under `paths.issues`. `followups [SPEC-N]` lists the open issues and an older project's parked record lists.
- `retro` — whether a retro is owed, and the milestone measured per package.
- `id` — the next node id, derived from every trace a number left (tree, files, records, commit subjects and spec-file paths across every reachable ref), never below what this repository already issued. Needs git ≥ 2.31 and a full clone.
- `claim [list|<WP-N|tree> [step]|end|release <WP-N|tree>]` — which worktree holds which package, or the tree.
- `migrate changelog|issues|packages|specs` — one-off moves of an older project's files to a newer shape. `packages` moves a project written by v0.31.x or earlier onto work packages: record statuses, a package file per legacy package, the old gate records' followups as issues. It refuses, and writes nothing, while anything of the old model is still in flight. As the last move out of format 1 it also stamps `version: 2` — alone, for a project v0.32.0 wrote. `specs` names the nodes as specs: every `TASK-N` becomes `SPEC-N` — the files under `paths.tasks` (renamed `paths.specs`), and every reference in the tree, specs, Change Logs, brief, conventions, packages, issues and package records; the tree record's digests are re-pinned when they held before. It refuses while a package is open.
- `tree` — the tree rendered with names + record status. `version` — the runtime's version, a content fingerprint, and its `capabilities:`. `lang` · `locale` · `interview` · `hooks` · `uninstall` — init's helpers.

Use `validate` and `fresh` together in CI to check project structure and flag edits made outside the workflow. Reviewers still need to check whether the code satisfies the intended behavior.

[Workflow](WORKFLOW.md) · [File formats](.grovespec/templates/FORMATS.md) · [Changelog](CHANGELOG.md)
