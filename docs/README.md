# Naticake Documentation

Central documentation index for the **Naticake** monorepo (`v1.0.0`, first production release).
All technical documentation is maintained in English; end-user UI copy and API error messages are in Spanish.

## Current baseline (first production release, December 2026)

- **Monorepo:** Node.js 24 (`.nvmrc`), npm workspaces (`@naticake/backend`, `@naticake/frontend`), strict TypeScript, ESLint (with module boundaries), Prettier.
- **Tests:** 1,000+ automated tests (Vitest + Supertest, Testing Library on the frontend).
- **Backend modules:** `auth`, `users`, `test-phones`, `health`, `customers`, `catalog`, `combos`, `events`, `settings`, `orders` (`creation`, `editing`, `transitions`, `payments`, `queries`), `kds`, `reports`, `bot`, `whatsapp`, `whatsapp-catalog`, `online-payments`, `transfer-payments`, `push` (staff notifications), `storefront` (public menu). Each has a `README.md`.
- **Frontend:** React 19 PWA, mobile first, one folder per feature with its `README.md`.
- **CI/CD:** GitHub Actions (actions pinned to SHAs) with a disposable Postgres for migration checks on pull requests, and `prisma migrate deploy` + RBAC sync + Render deploy on `main`; CodeQL and Dependabot.

Start with the [case study](case-study.md) for the context and the main decisions.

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
- [`local-db.md`](operations/local-db.md) — Docker Postgres 17 daily workflow, `verify_init.sql`, `naticake_test` database, and rehearsing migrations against production dumps.
- [`root-files.md`](operations/root-files.md) — Reference table for every configuration file at the repository root.
- [`local-whatsapp.md`](operations/local-whatsapp.md) — Running the WhatsApp bot locally with a stable ngrok domain, and troubleshooting webhooks.
- [`environment.md`](operations/environment.md) — Every environment variable: naming rule, where it lives (local, CI, Render, GitHub) and the rules the validation enforces.
- [`reset-orders.md`](operations/reset-orders.md) — Clearing production orders, payments and bot conversations before handing over, with the expected check output.
- [`github-repository-settings.md`](operations/github-repository-settings.md) — Collaborator roles, branch rulesets, code security, Actions and visibility settings for the public repository.

### Planning (`docs/planning/`)

- [`roadmap.md`](planning/roadmap.md) — Completed phases, what is left before scaling (Render Starter, `pg-boss`, Meta templates), database/infrastructure backlog, and open decisions.
- [`backlog.md`](planning/backlog.md) — IEEE 830 + Gherkin specification written for EP-08 (Realtime KDS), EP-09 (WhatsApp AI Bot) and EP-10 (Reports & Operations). Kept as the requirements record (all three shipped in `v1.0.0`); the code and module READMEs are the source of truth where they differ.
- [`backlog-core-pos-archive.md`](planning/backlog-core-pos-archive.md) — Historical record of the epics and stories delivered in the internal core POS baseline (before `v1.0.0`).

## Quick Verification Command

Run the full monorepo quality gate from the repository root before opening any PR:

```bash
npm run check
```
