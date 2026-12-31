# GroveSpec

**Keep your specs in step with your code.**

GroveSpec helps Claude Code and Codex track what your software does as it changes. Follow a requirement to the code that implements it, see which features depend on it, and review the change alongside its tests.

[Try the example](#try-the-example) · [Quick start](#quick-start) · [How review works](#how-review-works) · [Reference](REFERENCE.md)

## What breaks if we change how money is stored?

The [expense tracker](examples/expense-cli) saves each amount as a whole number of Korean won. Suppose you want to support fractional amounts. The first file you might reach for is the storage module. What else needs a second look?

![The storage contract in SPEC-2 feeds three features. Add converts the amount to an integer, List displays it, and Report totals expenses.](examples/expense-cli-impact.svg)

The [storage contract](examples/expense-cli/docs/specs/SPEC-2.md#contract) defines the record. [Add](examples/expense-cli/docs/specs/SPEC-3.md#contract) converts the input to an integer, [List](examples/expense-cli/docs/specs/SPEC-4.md#contract) formats it, and [Report](examples/expense-cli/docs/specs/SPEC-5.md#contract) adds it up by category. Each declares its dependency on storage.

## Try the example

With Git and Node.js 18 or later, you can inspect the example without an AI account or a package install.

```bash
git clone --branch v1.0.2 https://github.com/starsh2001/grovespec.git
cd grovespec/examples/expense-cli
node ../../.grovespec/bin/grovespec.mjs tree
node ../../.grovespec/bin/grovespec.mjs impact SPEC-2
node ../../.grovespec/bin/grovespec.mjs validate
```

The tree shows five specs. The impact check names **SPEC-3, SPEC-4, and SPEC-5**. It follows dependencies recorded in the specs, so an undeclared dependency can escape the check. The last command checks the project's records and links. All three commands leave the example unchanged.

![The expense tracker’s spec tree with the command-line app at the root and four children, alongside links to the project documents](examples/expense-cli-tree.webp)

*The same five specs in an external dashboard. You can inspect the [tree](examples/expense-cli/docs/tree.md) and [spec files](examples/expense-cli/docs/specs) directly in the repository.*

## Quick start

### Set up Claude Code or Codex

Use Node.js 18 or later and Git 2.31 or later. Work in a Git repository with full history so GroveSpec can find previously issued spec numbers.

From the clone above or the [v1.0.2 archive](https://github.com/starsh2001/grovespec/archive/refs/tags/v1.0.2.zip), copy the entire `.grovespec/` folder to your project root. Copy the skill folders for one or both agents, preserving the paths.

- **Claude Code** — `.claude/skills/grovespec-*`
- **Codex** — `.agents/skills/grovespec-*`

Start a fresh session and say **`grovespec init`** in chat. The runtime uses Node's built-in modules. For independent reviews, make sure your agent can run the [configured number of reviewers](REFERENCE.md#parallel-worktrees) at once.

### Your first change

**Existing code?** The agent surveys the project and writes down how it behaves today. Independent reviewers compare the map with the code. You get to correct and approve it before planning changes.

**Starting fresh?** Describe what you're building and the rules it must follow. During planning, the agent turns your brief into a tree of specs and asks you to approve how the work is divided.

Try this request in a project that tracks expenses.

> Add a monthly spending limit. Warn me when I go over it, but still save the expense. Show me the affected specs and how you'll test the exact limit before you write code.

Then say **`grovespec next`** in chat to run the next step. Repeat it when you're ready to continue. To see what comes next without starting work, run this in your project root.

```bash
node .grovespec/bin/grovespec.mjs next
```

## How review works

A **spec** describes behavior that should still hold after the next change. A **work package** groups the edits, tests, and review for one change. The same spec can be part of many packages over its lifetime.

1. **Agree on behavior.** For the spending limit, should the warning appear when the total equals the limit or only when it exceeds it? The agent proposes an answer before implementing the feature.
2. **Build and test.** The agent updates the relevant specs, writes tests, implements the behavior, and records the test run. For this change, try totals just below, exactly at, and just above the limit.
3. **Review the change.** Independent reviewers compare the implementation and tests with the agreed behavior. GroveSpec ties the review to the code they saw and checks that it still matches at approval.
4. **Keep the history.** A clean package can receive machine approval when the recorded tests pass on that code. You can inspect and ratify it later. Risky choices and final approval of the spec tree stay with you.

Run another package when requirements change. At the end of a milestone, a retrospective looks for problems that cross feature boundaries. Ask for a release when you want to check readiness for internal use, testing, or service.

## Picking up work in another session

Ask the next agent to check the project before it starts editing.

> Show me the open work packages, which decisions need me, and whether any files changed outside GroveSpec. Wait for me before starting new work.

The agent can use `status` for pending decisions, `fresh` for edits outside the workflow, and `diff WP-1` to inspect a specific package. If you're automating a sequence of tasks, repeat the `grovespec next` skill and stop on `NOTHING_TO_WORK`. Read the reason before resuming.

## Reference

**v1.0.2** uses format 2. For an older project, read [Upgrading a project](REFERENCE.md#upgrading-a-project) before replacing any files.

[All nine skills and CLI](REFERENCE.md) · [Workflow](WORKFLOW.md) · [Design](METHODOLOGY.md) · [File formats](.grovespec/templates/FORMATS.md) · [Changelog](CHANGELOG.md)

<details>
<summary>CLI command index</summary>

Run commands with `node .grovespec/bin/grovespec.mjs` from the project root. See the [command reference](REFERENCE.md#cli) for arguments and examples.

[`.grovespec/bin/grovespec.mjs`](.grovespec/bin/grovespec.mjs) — validate · status · check · next · approve · reopen · ratify · diff · files · test · fresh · followups · issue · pin · id · claim · lang · locale · interview · hooks · uninstall · retro · migrate · package · impact · tree · post · release · placeholders · version

</details>

## Credits and license

GroveSpec draws on [OpenSpec](https://github.com/Fission-AI/OpenSpec), [BMAD-METHOD](https://github.com/bmadcode/bmad-method), and [Spec Kit](https://github.com/github/spec-kit).

[Apache-2.0](LICENSE) · [Notice](NOTICE) · [Trademark guidelines](TRADEMARK.md)

GroveSpec is a trademark of Sooho Choi. You can keep the functional names in your project and describe compatible tools. Give your own fork a distinct name.
