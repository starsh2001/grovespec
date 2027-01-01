# GroveSpec workflow and skills

> This document defines how GroveSpec actually runs — which steps, in what order, what comes out, and how the skills are divided.
> The *why* lives in [METHODOLOGY.md](METHODOLOGY.md).

---

## 1. The big picture

GroveSpec keeps a **ledger** beside the code: a spec tree that says how the product behaves now, the intent and history behind it, and the cross-module rules every change must keep. The work itself moves in **work packages** — the only unit of work — and the checks sit on the packages, not on every node.

```
init (once: config · scaffolding; brownfield: survey the code → all-built tree + issues → fidelity gate)
  → plan (#0 greenfield: intent → brief + invariants → the tree of planned nodes → packages → tree gate
          #N: issues · fresh hand-edits · new wants → disposition table → packages [→ tree gate])
  → per package:  start (scope gate · behavior gate) → build (tests first · code) → review ⇄ fix → approve
  → every package closed → retro (close run + one cross-node look → issues) → plan #N → …
  → revise anytime: a one-work package · a structural change (tree gate) · a hotfix → align
```

- **The spec tree is not a task list.** A node is a living spec — Contract · AC · Change Log — of how part of the product behaves. Its status is a record the runtime keeps from the packages: `planned` · `in-progress` (an open package holds it) · `built` (the last package that touched it closed). Drift — code that moved outside the skills — is computed by `grovespec fresh`, never stored.
- **A package is the only unit of work.** A request, an issue picked from the backlog, a hand edit's alignment, a contract change's reach: each becomes a package of the nodes it touches. A small fix is a one-work package on the same path. The package file is a board's Epic and its works are the Stories.
- **Gates sit on packages.** The **start gate** confirms the scope, and the **behavior gate** puts each member's contract — every behavior a user will see, who may do what — to the person before any code (both per `disposition.ask`; the person's planning document gives the recommendation, and `decisions` asks even what it already answers — never what the person already answered); the **end gate** is one review cycle over the package's diff — code and spec changes together. There is no cold spec check before the code: a spec's gaps show in the tests and in that review.
- **The tree gate** is the one cold check before code: after plan lays or reshapes the tree, cold reviewers check the decomposition (D1–D5), and the person approves it — in every mode.
- **A milestone** is the packages a plan opened, until all are closed and its retro closes it — however long that takes; it is not a time box. The workflow is **init → [main ⇄ release]**: every milestone is main work — prototype, feature, hardening, quality-up (placeholders to final resources) or cleanup, ordered by the plan — and a **version** (in-house · test · service) is made by `grovespec-release` when the person asks. A closed work package is **posted** once (`grovespec post`).
- **The person decides only decisions.** A gate that came out clean is recorded as the machine's (`approved_by: machine`) and passed through; the person is asked where a decision is theirs (`FORMATS.md` *A decision, not a stage*), and how often follows `disposition.ask`.
- **No id bookkeeping.** `grovespec next` names the one step that is due; `grovespec-next` runs it.

---

## 2. The nine skills

### init — set up the project (and reconfigure)
- **When**: at the start; re-invoke anytime to reconfigure (it re-asks the interview, updates config, recreates nothing).
- **What**: the fixed setup interview (`references/setup.md`: language · three dispositions — how often to ask, problems found along the way, cost vs thoroughness · routing hook · greenfield structure profile). Greenfield: empty scaffolding, then plan #0. Brownfield: **survey the code** (`references/code-to-tree.md`) into the existing tree as `built` (`origin: mapped`, honest even if ugly), park what is wrong as issues, write the code-derived brief — then the **survey fidelity gate**: cold reviewers check the map against the code (F1–F4), and the person approves it.
- **Output**: `.grovespec/config.yaml`; brownfield: tree.md + specs/ (all `built`), brief.md, conventions.md, issues, `tree.verify.yaml`.

### plan — decide what to build next, and own the tree gate
- **When**: the tree is empty (plan #0), or every package is closed and parked work exists (plan #N); `next: tree → grovespec-plan` for the tree gate alone.
- **What**: **#0** — draw out the intent (`references/explore.md`), write the frozen intent record (ref/) and the brief with its `### Invariants`, lay the whole tree of thin planned nodes with their `refs` (`references/spec-to-tree.md`). **#N** — collect the open issues, `fresh` and new wants; cluster by the underlying hole; propose a disposition per cluster (build · structural · align · hold · drop) with a recommendation; the person confirms the table. Both make the **packages** (`grovespec package add` — goal, works, nodes, model, `after`; `grovespec impact` pulls a contract change's dependents into the same package). A changed shape or `refs` ends at the **tree gate**.
- **Output**: ref/ record + index, brief, tree.md + planned specs, package files, issue dispositions; `tree.verify.yaml` when the gate ran.

### package — start and build one package
- **When**: `next: WP-N start` or `WP-N build`.
- **What**: **start** — confirm the scope per `disposition.ask`, then `grovespec package start WP-N [--human]`, committed `start WP-N: …`; then the **behavior gate** — each member's spec written before any code (a thin node gets its full Contract and AC from its `refs`; a built node's spec is changed to what it will do), with a `WP-N: …` line in its Change Log; every behavior a user will see that the package adds or changes goes to the person with a recommendation — the planning document's answer first; what the person already answered is not asked again — in one ask per package (per `disposition.ask`: `decisions` asks the requirements and takes the smaller choices, `details` asks them all, `auto` takes the recommendations); each member's contract is committed `SPEC-N: spec — …`. **build** — for each work: tests first, then code to the approved spec, one `SPEC-N: …` commit per member, the work's Status kept in the package file. `grovespec test WP-N` hands it to review, which runs in the same session.
- **Output**: the members' code, tests and specs; the package in `review`.

### review — the package's end gate
- **When**: straight after the build, in the same session (`grovespec-package` continues into it); `next: WP-N review` when a build stopped before it.
- **What**: the tests mapped to the members' AC, then a cold review of `grovespec diff WP-N` only — code roles (correctness · security · maintainer · breaker · test-quality), each also asking whether the diff keeps the brief's invariants, whether its complexity earns its keep, and whether product code cites the process. **Must-fix is two kinds**: the package breaks what it promised (an AC, a Contract, an invariant), or data destruction, a security hole, a wrong pass or block on the normal path. Everything else worth a look becomes an issue. A clean pass is sealed (`pin WP-N`) and taken on the record (`approve WP-N`), which closes the package and writes its members `built`.
- **Output**: `.grovespec/review/WP-N.review.yaml`; the package closed, or must-fix items for fix.

### fix — close the must-fix items
- **When**: `next: WP-N fix`.
- **What**: one item at a time — plan → cold plan review → apply → cold confirmation of that item alone — then back to review, which seals.

### revise — change what is built, or the tree's shape
- **When**: a single change to built behavior, a structural change, or a hotfix.
- **What**: a behavior change becomes a **one-work package** (its dependents in the same package — never a reopen); a split · merge · move or a `refs` change edits `tree.md` and re-arms the tree gate (`reopen tree decomposition`); **a hotfix flips the order** — committed first as `hotfix: …`, then `next` routes its alignment ahead of package work and one `align <sha7>: …` commit brings the owners' specs to what the code now does.

### retro — the milestone's closing look
- **When**: every package is closed and SPEC- work landed since the last retro.
- **What**: the milestone's numbers (`grovespec retro` — per package: stage, model, AC against budget, commits, review rounds), then **the close run** — the whole suite (`milestone.test`) and a direct run of the product, once; a failure becomes a package that fixes it. Then **one cross-node cold wave** (journey · seam — the defect class no package-scoped review sees — and doc-truth, the current documents held against the code). Defects become issues; the lenses never open work. A stale document line is amended in the retro commit. The record may suggest one change to `disposition`.
- **Output**: `<paths.review>/retro-N.md` + the close run's log + issues, committed `retro #N: …`.

### release — make a version
- **When**: the person asks for a version — in-house, test or service — or `next` offers one when work was built since the last.
- **What**: the checks that kind needs since the last version of that kind — every kind no open must-fix and a clean install-and-run; test adds one wave of cold security review; service also no placeholders, the final check and the last service version's data still opening. A defect a few lines close is fixed in place; anything bigger goes back to main as work and the version is not made. When everything passes, `grovespec release add` records it.

### next — run the one step that is due
- **What**: asks `grovespec next`, invokes that one skill, and stops — `NOTHING_TO_WORK` as its last line when nothing can go on without the person, so a loop can stop on it. It carries no rules of its own.

---

## 3. The cold-review engine: two targets (package · tree)

One shared engine (the installed `grovespec-review/references/reviewers.md`), two targets:
- **package** (review) — the package's diff + its members' AC·Contract + the test results + the brief's invariants. Never the wider codebase: that bound keeps the cost flat as the project grows.
- **tree** (the tree gate) — *decomposition* (plan: D1–D5 — scope coverage · system completeness · actor closure · boundaries · depth) or *fidelity* (init: F1–F4 — the survey against the code).

Shared rules:
- **Fresh eyes**: a reviewer sees only the target and its criteria — a subagent with empty context, never how the target was built.
- **Different roles and differently-armed waves**: identical reviewers see the same weakness; each wave runs a search strategy the earlier ones did not.
- **find → fix** (a package's review — the tree gate is one cold wave and the person's look): find repeats until `find_streak` consecutive waves confirm no new must-fix; fix closes the confirmed items one at a time, each with its own cold confirmation. `find_streak`, `plan_streak` and the reviewer count per level come from config, derived at init from `disposition.rigor` — never asked as numbers.
- **Categories, not severity**: five must-fix categories (the two kinds above) and two record categories; the handling is fixed per category.
- **Stop safety**: a find-wave budget, and a fix whose confirmation fails twice, escalate to the person; reaching a cap is never a pass.

---

## 4. Spec file format (concept only)

A spec holds *concept* only — it does not record what the code looks like (that is read from the code). YAML frontmatter + fixed sections (`Overview · Requirements · Contract · AC · Change Log` — the entries in `specs/changelog/SPEC-N.md`); the exact format is `.grovespec/templates/FORMATS.md`, with a template at `.grovespec/templates/spec.md`.

- Position is held by tree.md — a spec does not record its parent. tree.md holds every node, planned ones included.
- Source ownership is held by frontmatter `refs`: current coordinates under `paths.ref`, or explicit `[]`. It is assigned at the tree level and checked by the tree gate.
- `status` is the record (`planned` · `in-progress` · `built`), written by the runtime only.
- "Which code changed how" is held by git — **every step ends by committing what it wrote** (`FORMATS.md` "Commits"): members' code in **`SPEC-N:` commits** (the diff boundary review reads), gate commits as `start|review|fix|approve WP-N: …`, the rest step-named (`plan #N: …` · `retro #N: …` · `verify tree: …`). "Why it changed" is the Change Log, one line per package that changed the node.

---

## 5. Sessions and tokens

- **review** and the **tree gate** spawn their cold reviewers as **subagents** (empty context = independence). They run from the main session; **never run a grovespec skill *as* a subagent** — it then cannot spawn reviewers and degrades to a warm self-check. A reviewer is spoken to once, by its spawn prompt; before each wave the previous wave's residents are cleared (`reviewers.md` §Spawning).
- **Bounded sessions.** A package's build and its review run in one session — its reviewers are cold subagents, so the review never inherits the context that built the code — and its fix runs in a new one, so a session's context stays bounded. The package's build runs on the package's model, which `next` names.
- **Cost stays flat** because the expensive scrutiny is bounded: one review cycle per package, over its diff, and one tree check per structural change — not a cycle per node and per step.
- **Several worktrees of one repository can build at once.** Each worktree has its own runtime and ledger, committed on its branch. What crosses worktrees is shared through the git common directory: **ids** (`grovespec id`, `issue add`, `package add` never issue one number twice) and **claims** — a package step runs `grovespec claim WP-N <step>`, a tree-wide step (tree gate · plan · retro) `grovespec claim tree <step>`, and another worktree skips what is held. A package closed on a branch is honoured as a done mark until that branch is merged. The merge itself stays manual (README *Parallel worktrees*).

---

## 6. How the skills are divided

1. **By phase of a package** (start and build · review · fix) and by tree-wide pass (init · plan · retro · release), with revise for changes and next as the driver — nine skills.
2. **Cold subagents where independence is needed** (review, the tree gate). Never nest a grovespec skill inside a subagent.
3. **Thin skill bodies**: the rules live in the skills; the shared review mechanics in `reviewers.md`, loaded only when a cycle runs; the *why* in METHODOLOGY.
4. **A driver picks the step; a gate it takes says so; it stops at decisions, not stages.** A clean, sealed gate is taken on the record by the skill that sealed it — `approve` re-verifies the seal and the bound test run first — and `status` names every machine-taken package until a person ratifies it. The tree gate is the person's in every mode.

---

## 7. Not yet settled

- **Measurement** of the redesign against the comparison experiment (`tests/bench/sdd-compare/`): cost within ten times plain, document drift 0–1, a blind code reading of B+ or better.
- The board adapter that reads package files as Epic and Story cards.
- When several agents work *different branches at the same time*, the merge — ids and claims (nodes, done marks, the tree) are coordinated across the worktrees of one repository (§5), but shared ledger files edited on two branches still conflict as text at merge (spec conflicts — the failure other spec tools hit when parallel changes touch the same requirement).
