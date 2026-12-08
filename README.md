# Naticake Workspace

Full-stack TypeScript monorepo for **Naticake**, an order management, POS, kitchen display (KDS), catalog, events, and customer operations platform.

## Tech Stack

- **Runtime:** Node.js 24 (`.nvmrc`) with npm workspaces (`ESM`)
- **Backend (`@naticake/backend`):** Express 5, TypeScript, Prisma 7, PostgreSQL 17, Zod, Pino, Argon2, JWT, Vitest + Supertest
- **Frontend (`@naticake/frontend`):** React 19, Vite, Tailwind CSS v4, React Router (lazy-loaded routes), Zustand, Vite PWA, Vitest
- **Infrastructure & CI/CD:** Docker Compose (local Postgres), GitHub Actions, Render (API), Vercel (PWA), Supabase (PostgreSQL + Storage)

## Repository Structure

```text
naticake-workspace/
├── apps/
│   ├── backend/          # REST API, Prisma schema/migrations, domain modules
│   └── frontend/         # React PWA (POS, KDS, Orders, Catalog, Events, Admin)
├── docker/               # Postgres init scripts (test database)
├── .github/workflows/    # CI/CD pipeline (checks, migrations, deploy)
├── docker-compose.yaml   # Local PostgreSQL 17 service
└── render.yaml           # Render Blueprint for production API
```

## Prerequisites

- **Node.js** `>= 24`
- **Docker** & **Docker Compose** (for local PostgreSQL)

## Local Development

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start local PostgreSQL**

   ```bash
   npm run db:up
   ```

3. **Configure environment variables**

   Copy `.env.example` to `.env` inside `apps/backend/` (and `apps/frontend/` if applicable) and fill in the local values.

4. **Generate Prisma client and apply migrations**

   ```bash
   npm run db:generate
   npm run db:migrate:dev
   ```

5. **Run backend and frontend**

   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```

## Root Scripts

| Command                     | Description                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------- |
| `npm run check`             | Runs `format:check`, `lint`, `typecheck`, `test`, and `build` across all workspaces |
| `npm run format`            | Formats the entire repository with Prettier                                         |
| `npm run lint`              | Runs ESLint in all workspaces                                                       |
| `npm run typecheck`         | Generates Prisma client and runs TypeScript checks in all workspaces                |
| `npm test`                  | Runs Vitest suites across backend and frontend                                      |
| `npm run build`             | Builds backend (`dist/`) and frontend PWA (`dist/`)                                 |
| `npm run db:up` / `db:down` | Starts or stops the local PostgreSQL container                                      |
| `npm run db:status`         | Checks Prisma migration status                                                      |

## Architecture Highlights

- **Test/Live Data Isolation:** Every domain read and write is scoped via `DataScope` (`isTest`), isolating `DEV` test data from live production data.
- **RBAC & Financial Access:** Fine-grained permissions enforced at route and domain levels; monetary fields and payment logs are stripped when `orders:view_financials` is absent.
- **Transactional Integrity:** Order state transitions, edits, and split payments run inside `Serializable` transactions with integer-cent monetary arithmetic.
- **CI/CD Gate:** Merges to `main` run the full `check` suite, apply Prisma migrations (`prisma migrate deploy`), sync RBAC roles/permissions, and trigger the Render production deployment.

## Team

Built by students of the Software Development Technology program at Universidad del Valle
(Cali, Colombia), for a real client:

- Miguel Zuluaga
- Leonardo Ríos Saavedra
- Emerson Albornoz Suárez
- Laura Celeste Berrío Parra
- Felipe García
- Keyner ([@Keyner14](https://github.com/Keyner14))

## License

All rights reserved. The code is public so it can be read and evaluated; using it requires
written permission. See [`LICENSE`](LICENSE). Security issues: see [`SECURITY.md`](SECURITY.md).
