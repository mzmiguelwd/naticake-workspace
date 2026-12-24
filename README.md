# Naticake

**Order management for a real cookie business, built mobile first.** Counter sales, a live
kitchen screen and a WhatsApp ordering bot, in one app the owner runs from her phone.

Before Naticake, every daily sale was written by hand into a WhatsApp chat and orders arrived as
free-form messages. This app replaces that with:

- **Caja (POS):** a checkout designed for one hand on a phone: products, combos, discounts,
  customer, delivery or pickup, scheduling and split payments.
- **Cocina (KDS):** the kitchen sees today's orders live (Server-Sent Events) and moves them
  through _pendiente → en preparación → listo → entregado_.
- **WhatsApp bot:** customers order from WhatsApp with buttons, lists and the native WhatsApp
  cart; a first order asks who it is for; an optional LLM assistant (Gemini) answers free text;
  staff take over any conversation from an inbox in the app and get a push notification when a
  transfer proof arrives.
- **Online payments:** a single-use payment link per order (Wompi), confirmed by webhook and
  re-read from the gateway before an order reaches the kitchen.
- **Bank transfers:** without a gateway, the bot sends the payment instructions, the customer
  sends the receipt, and staff confirm the money in the bank from the chat before the kitchen
  sees it. Receipts stay in WhatsApp: the app keeps no copy.
- **Public menu:** the home page, drawn like the shop's kiosk, shows the menu with photos and
  prices, how to order, a fortune cookie that suggests what to try (its notes are edited in
  Settings), the combos, whether the shop is open and where to find it, with a button to order
  on WhatsApp. No sign-in needed.
- **Back office:** orders, customers, catalog, combos, events and fairs, opening hours, staff and
  sales metrics.

> **Status (December 2026):** version 1.0.0 is live and the owner is trying it step by step, starting
> with orders and sales metrics. The WhatsApp bot is built and tested on Meta's test number, but it
> is not in use: activating it needs another phone line or a change to the shop's current WhatsApp.
> Online payments and the LLM assistant are also built and turned off.

> Source-visible for evaluation. All rights reserved: see [License](#license).

## Screenshots

The app is used mostly on a phone, so that is how it is shown. Taken with test data (the Dev
role), so no real customer appears.

**Public page and staff app**

<p align="center">
  <img src="docs/screenshots/landing.jpeg" alt="Public page: the cookies on a cake stand under the kiosk awning" width="200" />
  <img src="docs/screenshots/vitrina.jpeg" alt="Public page: the vitrine with categories as paper tags and prices" width="200" />
  <img src="docs/screenshots/caja-checkout.jpeg" alt="Caja: the order summary at the counter" width="200" />
  <img src="docs/screenshots/cocina.jpeg" alt="Cocina: the live kitchen queue by delivery time" width="200" />
</p>

**Ordering on WhatsApp and verifying the payment**

<p align="center">
  <img src="docs/screenshots/whatsapp-bot.jpeg" alt="WhatsApp bot: greeting, main menu and the native catalog" width="200" />
  <img src="docs/screenshots/whatsapp-pago.jpeg" alt="WhatsApp bot: order registered with the transfer instructions" width="200" />
  <img src="docs/screenshots/notificacion.jpeg" alt="Push notification to the staff: a transfer proof to verify" width="200" />
  <img src="docs/screenshots/chats.jpeg" alt="Chats: the proof received and the payment confirmed from the app" width="200" />
</p>

## How it is built

```mermaid
flowchart LR
  subgraph Clients
    PWA["React PWA<br/>(Vercel)"]
    WA["WhatsApp<br/>customers"]
  end
  subgraph API["Express API (Render)"]
    Orders["orders<br/>state machine"]
    Bot["bot<br/>guided flow + LLM"]
    KDS["kds<br/>SSE hub"]
    Pay["online-payments"]
    Transfer["transfer-payments<br/>proofs + staff review"]
  end
  DB[("PostgreSQL 17<br/>Supabase")]
  Meta["Meta Cloud API"]
  Wompi["Wompi"]
  Gemini["Gemini"]

  PWA -->|"/api, same origin"| Orders
  KDS -.->|"live queue, SSE"| PWA
  WA <--> Meta
  Meta <-->|"webhook, messages"| Bot
  Bot --> Orders
  Bot --> Gemini
  Pay <-->|"payment links, webhook"| Wompi
  Pay --> Orders
  Bot -->|"transfer proofs"| Transfer
  Transfer --> Orders
  Orders --> DB
```

- **Modular monolith:** each backend module is `routes → controller → service → repository`, and
  modules only talk through their `index.ts`, enforced by a custom ESLint rule. Only repositories
  touch the database; only one repository can change an order's status.
- **Correct money:** integer cents everywhere; order transitions, edits and payments run in
  `Serializable` transactions; the bot never computes prices, the server does.
- **Test in production safely:** every read and write is scoped by `DataScope` (`isTest`). A
  developer role and registered test phones create test data that never mixes with real sales,
  so the WhatsApp bot can be tried end to end without touching real sales.
- **Permissions, not roles, in code:** fine-grained permissions on every route; money and phone
  numbers are stripped from responses when the user may not see them.
- **Mobile-first UI rules:** a written guide decides page vs panel vs dialog, skeletons, copy and
  16 px inputs ([UI patterns](docs/architecture/ui-patterns.md)).
- **Quality gate:** 1,000+ automated tests (Vitest, Supertest); `npm run check` runs format, lint,
  types, tests and build; CI applies migrations and deploys from `main` only, with actions pinned
  to commit SHAs, CodeQL and Dependabot.

More: [case study](docs/case-study.md) · [architecture](docs/architecture/backend.md) ·
[decisions (ADRs)](docs/decisions/README.md) · [enterprise audit](docs/audit/README.md) ·
[all docs](docs/README.md).

## Tech stack

- **Runtime:** Node.js 24 (`.nvmrc`) with npm workspaces (`ESM`)
- **Backend (`@naticake/backend`):** Express 5, TypeScript, Prisma 7, PostgreSQL 17, Zod, Pino, Argon2, JWT, Vitest + Supertest
- **Frontend (`@naticake/frontend`):** React 19, Vite, Tailwind CSS v4, React Router (lazy-loaded routes), Zustand, Vite PWA, Vitest
- **Infrastructure & CI/CD:** Docker Compose (local Postgres), GitHub Actions, Render (API), Vercel (PWA), Supabase (PostgreSQL + Storage)

## Repository structure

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

## Local development

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start local PostgreSQL**

   ```bash
   npm run db:up
   ```

3. **Configure environment variables**

   Copy `apps/backend/.env.example` to `apps/backend/.env` and fill in the values tagged `[local]`.
   Set `INITIAL_ADMIN_USERNAME` and `INITIAL_ADMIN_PASSWORD` (12+ characters) for the first admin.
   The frontend needs no `.env`: it calls `/api`, which Vite proxies to the backend.

4. **Generate Prisma client, apply migrations and seed**

   ```bash
   npm run db:generate
   npm run db:migrate:dev
   npm run db:seed --workspace=@naticake/backend
   ```

   The seed creates the permissions, the roles and the first admin only where missing, so it is
   safe to run again. To start over, run
   `npx prisma migrate reset` in `apps/backend/` (it drops the local data, then migrates and seeds).

5. **Run backend and frontend**

   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```

## Root scripts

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

## Team

Built by students of the Software Development Technology program at Universidad del Valle
(Cali, Colombia), for a real client:

- **Miguel Zuluaga:** developer, product owner (requirements and every decision with the client)
  and work distribution across the team.
- Leonardo Ríos
- Emerson Albornoz
- Laura Berrío
- Felipe García
- Keyner Meneses

## License

All rights reserved. The code is public so it can be read and evaluated; using it requires
written permission. See [`LICENSE`](LICENSE). Security issues: see [`SECURITY.md`](SECURITY.md).
