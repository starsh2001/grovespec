# Structure profile — command-line tool
<!-- Copied into conventions.md `### Structure` (in config.language) with the tree for this project's stack only — kept a pattern with its example names, never one entry per feature. A difference the person asks for goes under "Deviations". Roots follow config paths (src · tests · docs). -->

- **Code by command.** One module per command under `commands/` — it reads the parsed arguments and calls the logic. The logic lives in feature modules beside it (`sync/`, `report/`) that know nothing of arguments or the terminal, so tests call them directly.
- **Splitting.** A feature splits when it holds two things a person would name separately, or two commands need different parts of it.
- **Shared code** that two or more features use goes in `shared/`, which never imports a feature or a command.
- **Entry points.** One: `cli` (or `main`, `__main__.py`, `Program.cs`) parses the arguments and dispatches to a command. The installed command name is the package name.
- **Output and exit codes** are decided in the command layer only; feature code returns values or raises errors.
- **Tests mirror code**: `tests/<feature>/` for each feature; end-to-end tests that run the built command in `tests/e2e/`.
- **Resources** the tool ships (templates, default config) in `resources/`, found relative to the installed program, never the working directory.
- **Docs and specs** in `docs/`, usage in the README. **Scripts** in `scripts/`. **Packaging** (build and release config) at the root or in `packaging/`.

Python
```
pyproject.toml          # [project.scripts] tool = "tool.cli:main"
src/tool/
  cli.py  __main__.py
  commands/  sync.py  report.py
  sync/  planner.py
  shared/  paths.py
  resources/default.toml
tests/sync/test_planner.py
tests/e2e/
docs/  scripts/
```

TypeScript / Node
```
package.json            # "bin": { "tool": "dist/cli.js" }
src/
  cli.ts
  commands/  sync.ts  report.ts
  sync/  planner.ts
  shared/  paths.ts
resources/default.json
tests/sync/planner.test.ts
docs/  scripts/
```

C# / .NET
```
Tool.sln
src/Tool/
  Program.cs  Tool.csproj
  Commands/  SyncCommand.cs  ReportCommand.cs
  Sync/  Planner.cs
  Shared/  Paths.cs
  Resources/default.json
tests/Tool.Tests/Sync/PlannerTests.cs
docs/  scripts/
```
