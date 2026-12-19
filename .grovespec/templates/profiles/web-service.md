# Structure profile — web service
<!-- Copied into conventions.md `### Structure` (in config.language) with the tree for this project's stack only — kept a pattern with its example names, never one entry per feature. A difference the person asks for goes under "Deviations". Roots follow config paths (src · tests · docs). -->

- **Code by feature.** One module per feature under the source root (`orders/`, `accounts/`), holding its routes or handlers, its logic and its data access. Never one folder per technical layer across features.
- **Splitting.** A feature splits when it holds two things a person would name separately, or another feature needs only part of it.
- **Shared code** that two or more features use goes in `shared/`, which never imports a feature. Code one feature uses stays in it.
- **Entry points.** The server starts in `main` (`Program` in .NET); each feature's HTTP surface is its `routes` (or `endpoints`) file; configuration is read in one place, `config`.
- **Tests mirror code**: `tests/<feature>/` for each `<feature>/`; slow end-to-end tests in `tests/e2e/`.
- **UI and assets**: pages and components under `web/` by the same feature names; static files in `web/static/` (or `public/`).
- **Docs and specs** in `docs/`. **Scripts** for development and operation in `scripts/`. **Deploy** files (container, CI, infrastructure) in `deploy/`. Secrets never in the repository — only `.env.example`.

Python
```
pyproject.toml
src/shop/
  main.py  config.py
  orders/  routes.py  service.py  repository.py
  shared/  db.py  errors.py
tests/orders/test_service.py
tests/e2e/
web/static/
docs/  scripts/  deploy/Dockerfile
```

TypeScript / Node
```
package.json
src/
  main.ts  config.ts
  orders/  orders.routes.ts  orders.service.ts  orders.repo.ts
  shared/  db.ts  errors.ts
tests/orders/orders.service.test.ts
web/  public/
docs/  scripts/  deploy/
```

C# / .NET
```
Shop.sln
src/Shop.Api/
  Program.cs  appsettings.json
  Orders/  OrdersEndpoints.cs  OrderService.cs  OrderRepository.cs
  Shared/  Db.cs
tests/Shop.Api.Tests/Orders/OrderServiceTests.cs
docs/  scripts/  deploy/
```
