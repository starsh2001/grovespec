# Structure profile — library
<!-- Copied into conventions.md `### Structure` (in config.language) with the tree for this project's stack only — kept a pattern with its example names, never one entry per feature. A difference the person asks for goes under "Deviations". Roots follow config paths (src · tests · docs). -->

- **One public surface.** A single entry module (`__init__.py`, `index.ts`, the public types of the assembly) exports what users import. Everything else is internal (`_internal/`, `internal/`, `internal` access) and may change without notice.
- **Code by concept.** One module per concept the library offers (`parse/`, `format/`). A concept splits when it holds two things a user would name separately.
- **Shared code** the concepts use goes in the internal `shared/`, never exported.
- **No side effects on import**: no global state, no I/O, no configuration read when the library is loaded.
- **Tests mirror code**: `tests/<concept>/` for each concept; tests of the public surface import it the way a user would, from the entry module only.
- **Examples** in `examples/`, each runnable and run by the test suite.
- **Docs and specs** in `docs/`, user-visible changes in `CHANGELOG.md`. **Scripts** in `scripts/`. **Packaging** (package metadata, build config) at the root.

Python
```
pyproject.toml
src/textkit/
  __init__.py           # the public surface
  parse/  _lexer.py  _parser.py
  format/  _writer.py
  _internal/shared.py
tests/parse/test_parser.py
tests/test_public_api.py
examples/  docs/  scripts/
CHANGELOG.md
```

TypeScript / Node
```
package.json            # "exports": "./dist/index.js"
src/
  index.ts              # the public surface
  parse/  lexer.ts  parser.ts
  format/  writer.ts
  internal/shared.ts
tests/parse/parser.test.ts
tests/public-api.test.ts
examples/  docs/  scripts/
CHANGELOG.md
```

C# / .NET
```
TextKit.sln
src/TextKit/
  TextKit.csproj
  Parse/  Parser.cs  Lexer.cs (internal)
  Format/  Writer.cs
  Internal/Shared.cs
tests/TextKit.Tests/Parse/ParserTests.cs
examples/  docs/  scripts/
CHANGELOG.md
```
