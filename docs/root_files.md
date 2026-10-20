# Root files

What each file at the repository root does, and what to keep in mind before changing it.
When you add a file to the root, add a row here in the same pull request.

## Workspace and tooling

| File                    | Purpose                                                                                                                          | Change with care because                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `package.json`          | Declares the npm workspaces (`apps/backend`, `apps/frontend`), the shared dev tools and the root scripts (`check`, `db:*`, ...). | `npm run check` is the single verification command; CI and docs rely on it. `engines.node` must match `.nvmrc`. |
| `package-lock.json`     | Locks exact dependency versions for the whole monorepo. CI, Render and Vercel install from it with `npm ci`.                     | Never edit by hand. Commit it together with the `package.json` change that caused it.                           |
| `.nvmrc`                | Single source of truth for the Node major version (24). CI reads it through `node-version-file`.                                 | Render (`NODE_VERSION` in `render.yaml`) and Vercel (project setting) do not read it: update them too.          |
| `eslint.config.base.js` | Shared ESLint base (JS and TypeScript recommended rules). Each workspace extends it from its own `eslint.config.js`.             | Workspace-specific rules, such as the Prisma import restriction, belong in that workspace, not here.            |
| `.prettierrc`           | Prettier options (single quotes, semicolons, trailing commas, 100 columns, LF line endings). Only place where line width is set. | Changing it reformats the whole repo and makes `format:check` fail until `npm run format` is run.               |
| `.prettierignore`       | Files Prettier must skip: build output, generated Prisma client, the lockfile and applied migrations.                            | Applied migrations must stay ignored: reformatting one changes its checksum and Prisma flags it as modified.    |

## Git and editor

| File             | Purpose                                                                                                                         | Change with care because                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `.gitignore`     | Files Git never tracks: dependencies, build output, generated Prisma client, `.env` files (not `.env.example`), logs, OS files. | Only `.env.example` files are versioned. Never commit real secrets.               |
| `.gitattributes` | Forces LF line endings on every platform and marks binary assets, so Windows checkouts match CI.                                | Changing the `eol` rule can mark many files as modified. Do it in its own commit. |
| `.editorconfig`  | Editor settings (UTF-8, LF, 2 spaces, final newline). Aligned with `.gitattributes` and `.prettierrc`.                          | Keep the three files consistent about line endings.                               |

## Local infrastructure

| File                  | Purpose                                                                                                              | Change with care because                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `docker-compose.yaml` | Local Postgres 17 on `127.0.0.1:5433`, started with `npm run db:up`. Credentials are for local use only.             | The Postgres major version must match Supabase. Init scripts only run when the data volume is first created. |
| `docker/`             | `postgres-init/01-create-test-db.sql` creates the `naticake_test` database the first time the volume is initialized. | Existing volumes need the manual command described in that script.                                           |

See `docs/local_db.md` for daily use.

## Deployment

| File                           | Purpose                                                                                                                                                           | Change with care because                                                                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `render.yaml`                  | Render Blueprint for the backend service `naticake-backend`: build and start commands, health check path, environment variables. Auto-deploy is off.              | A different service `name` creates a new, empty service. Blueprint sync applies changes on push to `main`. Secrets use `sync: false`.          |
| `.github/workflows/ci-cd.yaml` | Job `ci` (format, lint, typecheck, tests, build) on every PR and push to `main`. Job `deploy` on push to `main`: migrations, Render deploy hook, `/health` check. | The job name `Lint, test and build` is the required check in branch protection: renaming it blocks every PR. The deploy order must not change. |

See `docs/deployment.md` for the full flow and the one-time setup.

## Documentation

| Path    | Purpose                                                                           |
| ------- | --------------------------------------------------------------------------------- |
| `docs/` | Project documentation. File names are lowercase (`deployment.md`, `local_db.md`). |

## Not in the root (yet)

`README.md`, `CONTRIBUTING.md`, `CODEOWNERS` and the pull request template are planned for the team phase.
