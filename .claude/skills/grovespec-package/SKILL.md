---
name: grovespec-package
description: Starts and builds ONE work package — the start gate (its scope confirmed per disposition.ask, then `package start`), then its works — each built by one implementer subagent: each member node's spec brought to what it will do, tests first, code committed per node as `TASK-N:`, each work's Status kept in the package file, one `test WP-N` run that hands it to review — then runs that review in the same session (grovespec-review; the reviewers stay cold subagents). There is no separate spec check: the package's review reads the spec changes together with the code. Use when `grovespec next` names `WP-N start` or `WP-N build`, or the user asks to "start / build the package / build WP-3 / grovespec package / 작업 패키지 진행".
---

# grovespec-package

A work package (`WP-N`, one file in `paths.packages`) is the only unit of work: the nodes a plan gave one session and one implementer model, with its goal and its works (`FORMATS.md` "Work packages"). This skill runs its first two phases — **start** and **build** — then the review in the same session (`grovespec-review`); a fix list goes to `grovespec-fix` in a new session. This session orchestrates: each work is built by an implementer subagent, and each review wave by cold reviewer subagents, so what any of them read never piles up here.

> **Language: read it first.** Read `language:` from `.grovespec/config.yaml` (or `node .grovespec/bin/grovespec.mjs lang`) and write **every** reply in that language. These files are English; your output is not.

> **Decisions** follow `FORMATS.md` *Three kinds of decision*: GroveSpec's own you decide and record; a product one (a stack, a library, a behavior the spec leaves open) is asked per `disposition.ask` with a recommended option `(추천)` and its why, a "delegate" option and a free-form answer; a risky one is always asked.

> **Runs happen on the person's machine.** A test, the product or a measurement that drives their mouse, keyboard or windows, or changes their settings or services, runs only with their OK, every time; a test you write that does is named in `conventions.md`. Every run is bounded, owned and cleaned up (`FORMATS.md` "The person's machine").

> **Where it runs.** The main session, on the package's model — `grovespec next` names it, and a driver opens the session with it. It orchestrates; the works are built by implementer subagents (§2), never by running this skill *as* a subagent.

## 1. Start — the scope gate (`next: WP-N start`)
1. **Claim it:** `node .grovespec/bin/grovespec.mjs claim WP-N start` — non-zero = **stop** and report what it printed.
2. **Read the scope**: the package file (goal · works · nodes · stage · `after`), each member's Task, and the issues its works name.
3. **Confirm the scope per `disposition.ask`** — in the person's words: what the package will change, which parts of the product it touches, and what it leaves out.
   - `decisions` — the plan's confirmed table already holds this scope: ask only when something moved since (a member changed, an issue was added) or a product choice is still open.
   - `details` — show the scope and ask whether to start, with the recommendation.
   - `auto` — take it.
4. **`node .grovespec/bin/grovespec.mjs package start WP-N`** — add `--human` only when the person said yes to this scope in this session. A refusal (the tree gate pending · an `after` package not closed · a member in another open package · a blocker outside · a member another worktree holds) is reported, and the step stops.
5. **Commit the start on its own** — the package file and the member Tasks it set `in-progress` — as **`start WP-N: <goal>`**. The cycle diff counts from that commit. Then go straight on to the build in this session.

## 2. Build — the works, node by node (`next: WP-N build`)
**Claim it** (`claim WP-N build`; a start that ran in this session already holds it). **Start from a clean working tree** — unrelated changes would blur the package's diff; have the person commit or stash them first.

**One implementer subagent per work, one at a time.** Every call of a session re-reads all it has read so far, so a session that reads the code of every work grows until each call costs most of the build; a subagent reads one work's worth and ends. For each work, in order:
1. Set its Status `In Progress` in the package file.
2. **Spawn one implementer** (the host's subagent tool, on the package's model) with a prompt that *names*, never pastes: this skill's path and its §2a · §2b (the rules it follows), the package file and the work's heading (`### Wk`), its member Task ids, the earlier works' commits it builds on, and what it must return. It builds the work under §2a–§2b, commits each member, and returns: its commits (`TASK-N:` sha + subject), the tests it ran and their result, issues it filed, and **any decision it stopped at** — a subagent cannot ask the person, so a product, reversibility or tree-shape decision stops it before it acts.
3. **Check the return, not the code**: `git log --oneline` shows its commits, `git status` is clean, its test result is green. A stopped decision is asked here per `disposition.ask`; the answer goes to a fresh implementer that continues the same work. A failure it could not resolve is named under *Open*.
4. Set the work's Status `Review`.

**Implementer — read once** (the subagent, at its start): the package file · each member's Task and its Change Log file · the Contracts of the nodes members lean on (`blocked_by`) · the brief's risks and `### Invariants` · `conventions.md` · the issues the work names. Then **search the existing code** for the work's key words and answer *reuse, or write new?* before writing anything (why: METHODOLOGY §8). Inside the work, members in tree order; a value one member defines for another is an order, not a wait — build the definer first.

### 2a. The spec first — the Task says what the node will do
A node plan laid out is thin: a one-line responsibility, rough inputs and outputs, and `refs`. A built node this package changes says what it does *today*. Either way, before its tests, write the Task to what it will do after this package:
- **From its sources only** — exactly the ref headings its `refs` assigns (current through `ref/index.md`; a sample a heading links is part of it), the parent's Contract, and the issue the work names. `refs: []` means intentionally no ref source; ground it in the parent and the brief. Wrong ownership is a tree change — stop and hand it to `grovespec-revise` §B.
- **The Contract matters most** — what a consumer can observe: what it takes and gives, errors, ordering, empty cases. Mechanism stays out; defer it with `[→ child/deferred: …]`.
- **Narrowing is divergence** — a behavior the ref states for this node is carried, deferred with a marker, or recorded as a divergence in the Change Log; never silently shrunk.
- **AC** — one checkable claim per item, measurable non-functional targets included. `(gap)` marks what is deliberately left undefined; a gap the person must rule on is asked now (`FORMATS.md` "Ask as soon as you know").
- **`tdd`** — `true` by default; `false` only for what resists up-front tests, with `tdd_skip_reason`. A mapped node changing behavior is asked whether the change gets tests (recommend yes where a test can pin it).
- **Past the split limit** (`FORMATS.md` "Node size") the node is split, not grown — a tree change: stop and hand it to `grovespec-revise` §B.
- **A Contract change other nodes lean on**: `node .grovespec/bin/grovespec.mjs impact TASK-N` lists them. Plan puts the reached ones in this package; one that is not is asked now — finish without it and record an issue (`grovespec issue add --type bug --severity high --source review --nodes …`), or stop here so plan can widen the package.

Add one line to each member's Change Log file: **`WP-N: <what changed, and why>`**. The spec edit is committed with that node's code (below), so the review reads spec and code together.

### 2b. Tests first, then the code
- **Tests first** — from the AC, failing tests (per `tdd`; `(gap)` items are skipped). Then code until they pass.
- **The test command comes with the first tests.** Empty `review.test` (greenfield, before the first build) → derive it from the stack (`pytest`, `npm test`, `cargo test`, a `Makefile` target, …) and write it back now; ask only if you genuinely cannot tell, as a confirm of your best guess. It is one entry — one runner or one script over the fast per-unit tests. Slow integration tests go to `milestone.test`, run once at the milestone's close. Never append a second `&&` command or a machine's absolute path. The config change rides in the `TASK-N:` commit of the member whose tests it runs — the result seal covers `.grovespec/config.yaml` like any product file.
- **Reversibility gate.** A hard-to-reverse *how* (stack · architecture · data model), or one the review cannot judge (design direction · look-and-feel), is asked before it is built. An approved sample in the node's `refs` is already decided — follow it, never ship its sample values. Cheap, reversible choices you make and go.
- **The root, built the first time, stands up the base environment and the walking skeleton**: the stack chosen with the person (the least reversible decision — read the intent record's measurements first), and one real path through the main components end to end, with no feature logic. Its end-to-end test checks that the path connects, never what an empty slot gives. An empty slot pretends nothing: an unbuilt screen is not in the menu.
- **Write scope**: the members' code, tests, Tasks and Change Log files; `conventions.md` for a new cross-cutting rule, term or stack choice (append only — never node-local detail). Another node's code or Task is not yours to edit — except a line stating a rule this package changed, amended as `FORMATS.md` "A changed rule is changed wherever it is stated" says; a problem you see there follows `disposition.found` — by default an issue (`grovespec issue add --source review --severity …` — FORMATS.md "Issues").
- **Code that must diverge from its spec**: a detail → conform the code. The spec's own shape was wrong → change the member's Task in this package and say why in its Change Log. A change to the tree's shape (a new child, a split) → stop at a commit: build only this node's own part, add the rest as new planned nodes (`node .grovespec/bin/grovespec.mjs id`, `tree.md`), run `grovespec reopen tree decomposition`. `next` runs the tree gate first, then this package resumes.
- **No process references in product code.** Comments and identifiers say what the code does in product terms — never a node id, a package, plan or milestone number, a ruling date or "the person's ruling". The trail lives in the Change Log and the records.
- **Commit each member as `TASK-N: <what> — <summary>`** — its spec edit, code and tests (and the runner config, when this package set it), staged by path (never a blanket `-A`). These commits are what `grovespec diff WP-N` collects.

### 2c. Hand over — one test run (this session, after the last work)
1. **Everything is committed first.** Every code, test and runner change sits in a member's `TASK-N:` commit before the recorded run — `review.test` included. Anything left over (a test fixed last, the config) goes into a `TASK-N:` commit now, never into the hand-over commit: the review's `pin` refuses product changes outside the package's gate state, and `approve` refuses a run that no longer covers HEAD.
2. Run the suite until it is green on your side. Then **`node .grovespec/bin/grovespec.mjs test WP-N`** — it records the run into the package's result record and moves the package from open to review. A test that stays red because the product is wrong and you cannot fix it goes over as it is, named under *Open*; the review classifies it.
3. **Commit** the record, the test log and the package file as **`review WP-N: handed over — <the suite's result>`**, then `node .grovespec/bin/grovespec.mjs claim end`.

**Then review it in this session — `grovespec-review`, from its §1.** Its reviewers are cold subagents that never saw this build; this session only orchestrates them, and a classification it would make in its own favour (a find struck, a category lowered) goes to one cold defender. A second session would only reload the skills, the Tasks and the diff this one already holds. Stop only where the review stops (a must-fix list for `grovespec-fix`, a decision for the person).

> **Open and close in the step-report shape** (`FORMATS.md` "The step report"), one row per work. *Open / Your turn* typically carry: a work that could not finish and why · a decision asked · a node the contract change reached outside the package · a budget the package ran far over or under.
