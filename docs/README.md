# Naticake Documentation

Central documentation index for the **Naticake** monorepo (`v1.0.0`).
All technical documentation is maintained in English; end-user UI copy and API error messages are in Spanish.

## Current Baseline (`v1.0.0`)

- **Monorepo:** Node.js 24 (`.nvmrc`), npm workspaces (`@naticake/backend`, `@naticake/frontend`), strict TypeScript, ESLint, Prettier.
- **Test Suite:** 568 automated tests passing (518 backend + 50 frontend) via Vitest + Supertest.
- **Backend Modules Deployed:** `health`, `auth`, `users`, `test-phones`, `customers`, `catalog`, `events`, `orders` (`creation`, `editing`, `payments`, `queries`).
- **Frontend PWA Deployed:** React 19, Vite, Tailwind CSS v4, Zustand, route-level lazy loading (`React.lazy` + `Suspense`), `vite-plugin-pwa`.
- **CI/CD:** GitHub Actions (`v5`) with disposable Postgres 17 migration + `verify_init.sql` checks on PRs, and automated `prisma migrate deploy` + `db:sync-rbac` + Render deploy hook (`&ref=${GITHUB_SHA}`) + `/health` SHA polling on `main`.

## Directory Map

### Audit and decisions

- [`audit/README.md`](audit/README.md) — Enterprise audit plan (December 2026): phases, checklists and progress by module.
- [`decisions/`](decisions/README.md) — Architecture Decision Records (ADRs).

### Architecture (`docs/architecture/`)

- [`backend.md`](architecture/backend.md) — Modular monolith design, security & RBAC, `DataScope` (`isTest`) isolation, decoupled order/payment model, implemented API surface, and planned KDS/Bot subsystems.
- [`frontend.md`](architecture/frontend.md) — PWA structure, feature modules, route-level code splitting, in-memory session & permission handling, and error flow.
- [`ui-patterns.md`](architecture/ui-patterns.md) — Page vs master-detail panel vs dialog, loading indicators, feedback states, copy and shared UI building blocks.
- [`conventions.md`](architecture/conventions.md) — Folder layout, strict layering rules, testing standards (`__tests__/`), and step-by-step guides to add backend endpoints or frontend actions.

### Operations (`docs/operations/`)

- [`deployment.md`](operations/deployment.md) — Environments (Local + Production), single `/api` proxy path, GitHub Actions CI/CD pipeline, Render/Vercel/Supabase setup, and rollback/secret-rotation strategy.
- [`local_db.md`](operations/local_db.md) — Docker Postgres 17 daily workflow, `verify_init.sql`, `naticake_test` database, and rehearsing migrations against production dumps.
- [`root_files.md`](operations/root_files.md) — Reference table for every configuration file at the repository root.
- [`local-whatsapp.md`](operations/local-whatsapp.md) — Running the WhatsApp bot locally with a stable ngrok domain, and troubleshooting webhooks.
- [`environment.md`](operations/environment.md) — Every environment variable: naming rule, where it lives (local, CI, Render, GitHub) and the rules the validation enforces.
- [`github-repository-settings.md`](operations/github-repository-settings.md) — Collaborator roles, branch rulesets, code security, Actions and visibility settings for the public repository.

### Planning (`docs/planning/`)

- [`roadmap.md`](planning/roadmap.md) — Completed phases (`v1.0.0`), upcoming phases (KDS SSE, WhatsApp Bot, Reports), database/infrastructure backlog, and open decisions.
- [`backlog.md`](planning/backlog.md) — Full IEEE 830 + Gherkin active backlog for remaining milestones (EP-08 Realtime KDS, EP-09 WhatsApp AI Bot, EP-10 Reports & Operations), aligned with `v1.0.0` business rules.
- [`backlog_v1_archive.md`](planning/backlog_v1_archive.md) — Historical record of Epics and Stories delivered in `v1.0.0`.

## Quick Verification Command

Run the full monorepo quality gate from the repository root before opening any PR:

```bash
npm run check
```
