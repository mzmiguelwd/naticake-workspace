# Root Files Reference

Purpose and maintenance notes for every file at the repository root. Update this table in the same pull request whenever a root file is added or removed.

## Workspace & Tooling

| File                    | Purpose                                                                                                          | Change With Care Because                                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `README.md`             | High-level project overview, prerequisites, local setup, and root scripts.                                       | Keep synchronized with `package.json` scripts and `docs/README.md`.                                                    |
| `package.json`          | Declares npm workspaces (`apps/backend`, `apps/frontend`), shared dev tools, and root scripts (`check`, `db:*`). | `npm run check` is the canonical verification command used by CI and docs. `engines.node` must match `.nvmrc`.         |
| `package-lock.json`     | Exact dependency lockfile for the monorepo. CI, Render, and Vercel install from it with `npm ci`.                | Never edit by hand. Commit together with the `package.json` change that updated it.                                    |
| `.nvmrc`                | Single source of truth for the Node.js major version (`24`). Read by CI via `node-version-file`.                 | Render (`NODE_VERSION` in `render.yaml`) and Vercel project settings do not read it—update them too when bumping Node. |
| `eslint.config.base.js` | Shared ESLint flat config (JS and TypeScript recommended rules). Each workspace extends it.                      | Workspace-specific rules (e.g. Prisma import restrictions) belong in each workspace's own `eslint.config.js`.          |
| `.prettierrc`           | Prettier formatting options (single quotes, semicolons, trailing commas, 100 columns, LF).                       | Changing it reformats the repo and breaks `format:check` until `npm run format` is run.                                |
| `.prettierignore`       | Skips build output, generated Prisma client, lockfile, and applied migrations.                                   | Applied migrations must stay ignored: reformatting one alters its checksum and Prisma flags it as modified.            |

## Git & Editor

| File             | Purpose                                                                                                                                                        | Change With Care Because                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `.gitignore`     | Ignores `node_modules`, build output, `apps/backend/src/generated`, `apps/backend/uploads/`, `.env*` (except `.env.example`), `*.dump`, logs, and tool caches. | Only `.env.example` files are versioned. Never commit real secrets.            |
| `.gitattributes` | Enforces LF line endings (`* text=auto eol=lf`) across OSes and marks binary assets.                                                                           | Changing the `eol` rule can mark many files modified; do it in its own commit. |
| `.editorconfig`  | Editor defaults (UTF-8, LF, 2 spaces, final newline).                                                                                                          | Keep consistent with `.gitattributes` and `.prettierrc`.                       |

## Local Infrastructure

| File                  | Purpose                                                                                       | Change With Care Because                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `docker-compose.yaml` | Local Postgres 17 on `127.0.0.1:5433`, started with `npm run db:up`. Local credentials only.  | Keep Postgres major version aligned with Supabase and CI. Init scripts run only on first volume creation. |
| `docker/`             | `postgres-init/01-create-test-db.sql` creates `naticake_test` on first volume initialization. | Existing volumes require the manual command documented inside that script.                                |

See [`local-db.md`](local-db.md) for daily database usage.

## Deployment & Documentation

| File / Path                    | Purpose                                                                                                                                                           | Change With Care Because                                                                                                 |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `render.yaml`                  | Render Blueprint for `naticake-backend`: build/start commands, health check path, env vars, `autoDeployTrigger: 'off'`.                                           | Changing `name` creates a new empty service. Secrets use `sync: false`.                                                  |
| `.github/workflows/ci-cd.yaml` | Job `ci` (`Lint, test and build` + clean Postgres 17 migrations & `verify_init.sql`) and job `deploy` (migrations, `db:sync-rbac`, Render hook, `/health` check). | `Lint, test and build` is the required branch protection check—renaming it blocks PRs. Never alter deploy step ordering. |
| `docs/`                        | Modular project documentation (`architecture/`, `operations/`, `planning/`).                                                                                      | Master index lives at [`docs/README.md`](../README.md).                                                                  |

See [`deployment.md`](deployment.md) for the full CI/CD flow and platform setup.

## Planned for Team Phase

`CONTRIBUTING.md`, `CODEOWNERS`, and `.github/pull_request_template.md`.
