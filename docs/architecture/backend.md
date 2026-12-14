# Backend Architecture

Naticake is a POS, KDS, sales events, and AI WhatsApp bot platform for an artisan bakery. This document describes how `apps/backend` is designed, what is live in production, and what is still open. Task status lives in [`docs/planning/roadmap.md`](../planning/roadmap.md).

Each capability is marked **Done** (built and live) or **Planned** (designed, not built yet). Each module also has its own `README.md` with its rules and contracts.

---

## 1. Technical Decisions

| Topic           | Decision                                                                          | Status | Reason                                                                           |
| --------------- | --------------------------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------- |
| Architecture    | Modular monolith in `apps/backend`                                                | Done   | Single process, domain-isolated modules. Simple to operate, easy to split later. |
| Runtime         | Node.js 24 (`.nvmrc`), TypeScript (`strict: true`), native ESM (`NodeNext`)       | Done   | End-to-end type safety with Prisma; critical for transactional order logic.      |
| Framework       | Express 5                                                                         | Done   | Async errors propagate directly to the global error handler without wrappers.    |
| ORM / DB        | Prisma 7 (`@prisma/adapter-pg`) + PostgreSQL 17 (Supabase)                        | Done   | Client generated into `src/generated/prisma` (gitignored).                       |
| Validation      | Zod v4 (`z.strictObject`)                                                         | Done   | Validates env, HTTP inputs, webhooks and LLM tool arguments.                     |
| Auth & Crypto   | Argon2 password hashing + HS256 JWT (15 min) + rotated HttpOnly refresh cookie    | Done   | Short-lived in-memory access tokens with reuse detection and 10 s grace window.  |
| Test Isolation  | `AsyncLocalStorage` request context + `DataScope` (`isTest`)                      | Done   | Guarantees `DEV` sandbox operations never mix with live production data.         |
| Logging         | Pino JSON logger, internal `requestId`, fail-closed phone masking & key redaction | Done   | Masks phone numbers (`********4567`) and redacts secrets at any depth.           |
| Image Storage   | Pluggable `IMAGE_STORAGE_DRIVER` (`local` in dev, `supabase` in prod)             | Done   | Render's local disk is ephemeral; production stores images in Supabase Storage.  |
| Testing         | Vitest + Supertest (fakes, no database)                                           | Done   | Covers state machine, `isTest` isolation, RBAC, concurrency, and HTTP contracts. |
| Realtime        | Server-Sent Events (SSE) for KDS                                                  | Done   | KDS updates are one-way (server to kitchen display).                             |
| Background Jobs | In-process interval jobs (payment expiry, transfer reminders); `pg-boss` later    | Done   | Enough for one instance; `pg-boss` is planned before scaling out.                |
| WhatsApp        | Meta Cloud API + Gemini (guided flow first, LLM as fallback)                      | Done   | Official API; avoids business number bans from unofficial clients.               |
| Hosting         | Render Blueprint (`naticake-backend`)                                             | Done   | Persistent Node process for SSE streams and background jobs.                     |

---

## 2. Core Architectural Principles

- **Strict Layering:** `routes -> controller -> service -> repository`.
  - Business rules live exclusively in services.
  - Controllers translate HTTP and never import Prisma.
  - Services have zero knowledge of Express.
  - **Only `*.repository.ts` files (plus `shared/db` and `server.ts`) may import Prisma.** An ESLint `no-restricted-imports` rule enforces this.
  - Raw SQL APIs (`$queryRaw`, `$executeRaw`, and unsafe variants) are permitted only inside `shared/db/raw` (helpers several modules share) and a module's own `*.queries.ts` (SQL only that module needs, such as the reports aggregations); ESLint rejects them elsewhere. Repositories call those typed helpers and pass their Prisma client or transaction so no extra pool is created.
- **Strict Input Validation:** Every external input is validated with Zod (`z.strictObject` where applicable to reject unexpected fields).
- **Backend as Authority:** Hiding UI screens protects nothing; every route enforces `authenticate` and `requirePermission`.
- **Monetary Precision:** Monetary math in `orders/` and `payments/` executes in **integer cents** to prevent floating-point drift. Prisma `Decimal` values are explicitly converted when serializing responses.
- **Post-Commit Side Effects:** In-process domain events (`orders.events.ts`), future SSE broadcasts, and background jobs fire strictly **after** the DB transaction commits. Listener errors are caught and logged so committed writes never fail.
- **Dependency Injection:** `createApp(deps)` and `createXModule(deps)` receive their dependencies so unit and HTTP tests run with fakes and never require a `.env` or live database.

---

## 3. Folder Structure

```text
apps/backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/             # One init for the first release; applied migrations are never edited
│   ├── sql/verify_init.sql     # Integrity checks (CHECKs, triggers, partial indexes, RLS)
│   ├── sql/manual_sql.sql      # Reference copy of the SQL Prisma cannot express
│   ├── seed.ts                 # Idempotent permissions, roles and first admin (run manually)
│   ├── sync-rbac.ts            # Syncs permission catalog & system roles on deploy
│   └── __tests__/              # Seed logic unit tests
└── src/
    ├── config/                 # Zod-validated env (parseEnv + loaded env)
    ├── generated/              # Prisma client (gitignored; generated on build/typecheck/sync)
    ├── modules/
    │   ├── health/             # Reference module: GET /health ({ status, version })
    │   ├── auth/               # Login, refresh rotation, logout, /auth/me, permission cache
    │   ├── users/              # Staff CRUD, role assignment, last-admin protection
    │   ├── test-phones/        # TestPhone registry & phone classification
    │   ├── customers/          # Phone-keyed customer lookup, findOrCreate, history
    │   ├── catalog/            # Categories, products, image storage, active /menu
    │   ├── combos/             # Product bundles sold as one line
    │   ├── events/             # Sales events management (ACTIVE / CLOSED)
    │   ├── settings/           # Opening hours, exceptions and business parameters
    │   ├── kds/                # Kitchen queue + SSE stream
    │   ├── reports/            # Sales, retention and preparation-time metrics
    │   ├── whatsapp/           # Meta webhook (signature, parsing) and Graph API client
    │   ├── whatsapp-catalog/   # Sync of the catalog to the WhatsApp native cart
    │   ├── bot/                # Guided flow, LLM fallback, tools, inbox and handoff
    │   ├── online-payments/    # Payment links (Wompi or simulated checkout) and webhook
    │   ├── transfer-payments/  # Bank transfers verified from the chat
    │   ├── storefront/         # Public menu, combos and hours for the home page (no sign-in)
    │   ├── push/               # Staff push notifications (Web Push): a transfer proof to verify
    │   └── orders/             # Core transactional engine
    │       ├── creation/       # Order creation, schedule/prep validation, initial payments
    │       ├── editing/        # Partial order updates + OrderAuditLog
    │       ├── payments/       # Split/partial confirmed payments (Serializable tx)
    │       └── queries/        # Scoped list & detail queries (financial stripping)
    ├── shared/
    │   ├── context/            # AsyncLocalStorage request context & getDataScope()
    │   ├── db/                 # Prisma client, error helpers (isTransactionConflict), raw/
    │   ├── errors/             # AppError, httpErrors, global errorHandler
    │   ├── http/               # requestContext, global/route rate-limit, origin check
    │   ├── logger/             # Pino factory, phone masking, fail-closed sanitizer
    │   ├── permissions/        # Canonical PERMISSIONS constants
    │   ├── phone/              # Shared E.164 normalization (normalizePhone)
    │   └── sensitive-keys.ts   # Redacted key patterns for logs and error details
    ├── types/express.d.ts      # Express Request augmentation (req.id, req.log, req.user)
    ├── app.ts                  # createApp(deps)
    └── server.ts               # Composition root and graceful shutdown
```

`src/shared/` also holds `meta/` (Meta Graph helpers), `money/` (integer cents) and `time/` (`America/Bogota` dates).

---

## 4. Cross-Cutting Conventions

### Error Handling

- Services throw `AppError(code, status, message, details?, { cause }?)`.
- The global `errorHandler` responds with `{ "error": { "code", "message", "details?", "requestId" } }`. `details` is omitted when absent.
- `code` is a stable uppercase identifier (`[A-Z][A-Z0-9_]*`); `status` is an integer between 400 and 599 (invalid values throw `TypeError`).
- `message` is user-facing Spanish text.
- Zod validation errors map to `422 VALIDATION_ERROR` with `details: [{ field, message }]`.
- Malformed JSON maps to `400 INVALID_JSON`, oversized payloads to `413 PAYLOAD_TOO_LARGE`, other framework 4xx errors keep their status with `BAD_REQUEST`, and unknown routes return `404 NOT_FOUND`.
- Any 5xx error (including 5xx `AppError`) and any unexpected exception returns `500 INTERNAL_ERROR` with a generic message. Cause and stack are logged only under the same `requestId`.
- **Exception:** `GET /health` does not use the error envelope. It returns `{ status, version }` with `200` or `503` because the deploy workflow polls that exact shape.

### Public Error Details Safety

- `message` and `details` of 4xx errors reach the client. `details` is deep-copied as plain JSON data.
- If `details` contains non-plain JSON values (`Date`, Prisma `Decimal`, `Map`, `BigInt`), cycles, getters, or excessive nesting, all of `details` is dropped while the error response still sends; convert values before attaching them.
- Sensitive keys (passwords, tokens, cookies, secrets, connection strings) and phone/email-like keys listed in `shared/sensitive-keys.ts` are redacted at any depth. Pass technical diagnostics via `options.cause` (logged only, never sent).

### Request Context & Logging

- `requestContext` must be mounted first. Every request gets a fresh internal UUID (`req.id`, returned in `X-Request-Id`, attached to `error.requestId` and `req.log`). Client-sent request IDs are never reused or logged.
- Logs one `request completed` line per request (`error` for 5xx, `warn` for 4xx, `debug` for healthy `/health`, `info` otherwise) with query strings stripped from the logged path.
- Pino output is sanitized before writing (including interpolated messages, `err`, causes, and child bindings):
  - Phone-like fields (`phone`, `customerPhone`, `wa_id`, etc.) are masked keeping the last 4 digits (`********4567`). In free text, international numbers (`+` or `57` prefix) and Colombian mobile numbers (10 digits starting with `3`) are masked while dates and UUIDs are preserved.
  - Sensitive keys (`password`, `token`, `authorization`, `cookie`, `body`, etc.) are redacted at any depth; phone-like object keys are omitted; excessively deep subtrees are truncated.
  - **Fail-closed:** if sanitization throws, a generic safe record is emitted instead of the original log entry.
  - Sanitization also applies when `pino-pretty` (`pretty: true`) is enabled locally.
  - Always log static messages with minimal structured context; never log full request/user/customer objects, raw bodies, conversations, or credentials.

### Configuration, Routing & Language

- Environment variables are validated at startup in `config/env.ts`; missing or invalid variables exit the process with code `1`. `.env.example` and `render.yaml` stay synchronized.
- Backend routes have **no `/api` prefix**. The browser calls `/api/...`; Vite proxy (local) and `apps/frontend/vercel.json` (production) strip `/api`. The backend intentionally enables no CORS.
- Code, comments, commits, branches, and docs are in English. Only end-user strings (error `message`, UI labels, permission descriptions) are in Spanish.

---

## 5. Authentication, RBAC & Session Security (Done)

- **Login (`POST /auth/login`):** Email + Argon2 verification + active user check. Rate-limited to 5 failed attempts per IP+email per 15 min (`429` with `Retry-After`). Updates `lastLoginAt`.
- **Tokens:**
  - Access token: HS256 JWT (15 min), kept exclusively in frontend memory.
  - Refresh token: 64 random bytes; only its SHA-256 hash is persisted in `refresh_tokens`. Delivered solely via cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/auth` (7 days).
- **Rotation, Grace Window & Reuse Detection (`POST /auth/refresh`):**
  - Rotates the refresh token atomically inside a transaction (`updateMany`), revoking the old token and linking `replacedById`.
  - **10 s Grace Window (`REFRESH_GRACE_WINDOW_MS`):** Multiple browser tabs sharing one cookie can refresh simultaneously. A token rotated < 10 s ago is accepted once more while its replacement remains active, issuing a new session without revoking the token family.
  - Presenting a rotated token outside the grace window—or a token revoked by logout—revokes **all** refresh tokens for that user, logs a security event (`rotated_token_reused` at `warn`, `revoked_token_presented` at `info`, containing only `userId`, `refreshTokenId`, and `reason`), and returns `401 INVALID_REFRESH_TOKEN`.
  - Missing, unknown, expired, revoked, and reused tokens all return the identical `401 INVALID_REFRESH_TOKEN`.
- **Logout (`POST /auth/logout`):** Idempotent; revokes the current token, clears the cookie with matching attributes, and returns `204`.
- **Origin Check on Cookie Routes:** `POST /auth/refresh` and `POST /auth/logout` validate `Origin` against `ALLOWED_ORIGINS` (exact origins, no trailing slash); unexpected or malformed origins receive `403 FORBIDDEN_ORIGIN`. Requests without `Origin` are permitted (`SameSite=Strict`).
- **Current User (`GET /auth/me`):** Protected by `authenticate`, responds `{ user: { id, email, name }, role: { id, name, systemRole }, permissions, sandbox }` with `Cache-Control: no-store`. Password hashes are never selected.
  - `ADMIN` receives an empty `permissions` array; both backend and frontend treat `systemRole === 'ADMIN'` as full access.
  - `sandbox` is `true` strictly for `SystemRole.DEV` and cannot be toggled by clients.
- **Authorization & Cache:** `authenticate` loads user, role, and permissions through a 60 s TTL in-memory cache invalidated immediately upon user/role updates (`invalidateUserCache`). Deactivated users receive `401` even with a non-expired JWT. The last active `ADMIN` cannot be deactivated or demoted (`409 LAST_ADMIN`).
- **HTTP Hardening:** `helmet` (restrictive CSP), `trust proxy` (`TRUST_PROXY_HOPS`), global rate limit (300 req/min per client IP, excluding `/health` and webhooks, which have their own), and per-route rate limits.
- **RBAC Seeding & Sync:**
  - `prisma/seed.ts` (manual, idempotent) bootstraps permissions and initial roles (`Admin`, `Dev`, `Cashier`, `Kitchen`) without overwriting later app edits.
  - `prisma/sync-rbac.ts` (`npm run db:sync-rbac --workspace=@naticake/backend`, prefixed with `prisma generate`) runs automatically on production deploys in GitHub Actions to keep permissions and system roles synchronized.

### Core Permission Catalog

| Permission               | Scope / Purpose                                                                |
| ------------------------ | ------------------------------------------------------------------------------ |
| `orders:view`            | View orders                                                                    |
| `orders:create`          | Create orders (POS) and read `/menu`                                           |
| `orders:edit`            | Edit logistics, customer info, and items on non-terminal orders                |
| `orders:cancel`          | Cancel orders and inspect cancellation context                                 |
| `orders:advance_kitchen` | Move orders across kitchen states (`PENDING` <-> `IN_PREPARATION` <-> `READY`) |
| `orders:deliver`         | Mark `READY` orders as `DELIVERED`                                             |
| `orders:view_financials` | View monetary totals, delivery fees, payments, and payment audit logs          |
| `kds:view`               | Open the kitchen screen (Cocina)                                               |
| `events:view` / `manage` | View / manage sales events and fairs                                           |
| `combos:view` / `manage` | View / manage combos                                                           |
| `payments:confirm`       | Record, confirm, or reject payments                                            |
| `payments:void`          | Void confirmed payments                                                        |
| `transfers:verify`       | Verify WhatsApp bank transfers from the chat                                   |
| `products:manage`        | Catalog categories and products CRUD + image uploads                           |
| `customers:view`         | Search customers and view order history                                        |
| `customers:manage`       | Edit customer information                                                      |
| `chats:view`             | View WhatsApp bot conversations                                                |
| `chats:handoff`          | Take over and release WhatsApp conversations                                   |
| `reports:view`           | View sales, retention, and preparation-time metrics                            |
| `settings:manage`        | Opening hours, exceptions and business parameters                              |
| `users:manage`           | Manage staff users and role assignments                                        |
| `roles:manage`           | Manage custom roles (Product Phase 2)                                          |
| `dev:access`             | Development panel and test tools (`TestPhone` registry)                        |

---

## 6. Test Data Isolation (`DataScope` / `isTest`) & `TestPhone` Registry (Done)

- `authenticate` binds `{ userId, systemRole, isTest }` into `AsyncLocalStorage` (`shared/context/`).
- `getDataScope()` returns `{ isTest: true }` **only** for `SystemRole.DEV` and `{ isTest: false }` for every other role. No client header, query parameter, or body field can override `isTest`.
- Every domain repository (`customers`, `orders`, `events`, etc.) enforces `isTest: scope.isTest` on reads and writes. Cross-scope lookups return `404` (never `403`) so record existence is never leaked.
- **Database Trigger (Live):** PostgreSQL rejects any `Order` whose `isTest` value differs from its `Customer.isTest`.
- Production Supabase is real; test records are isolated via `isTest` and the `DEV` role. Never truncate production data.

### `TestPhone` Registry (`modules/test-phones`)

- Routes: `GET/POST /test-phones` and `PATCH/DELETE /test-phones/:phone`, protected by `authenticate` and `dev:access` (`ADMIN` bypasses). UI lives at `/dev`.
- **Phone Normalization (`shared/phone/normalizePhone`):** Explicit international format without `+`, 8–15 digits, first digit non-zero, optional leading `+` and ASCII spaces stripped. No country is inferred.
- Labels are trimmed up to 100 characters; empty string or `null` clears them. `PATCH` requires `label` and rejects unknown fields or phone mutations.
- **Classification (`classifyPhone(phone)`):** Queries only `Customer.isTest` and returns `ABSENT | REAL | TEST`. Errors propagate (never treated as available).
  - Real customer collision returns `409 PHONE_IN_USE_BY_REAL_CUSTOMER` (intentional limited existence disclosure without customer details).
  - Duplicate `TestPhone` returns `409 TEST_PHONE_ALREADY_EXISTS`.
- **Retirement (`DELETE`):** Deletes only the `TestPhone` entry, preserving historical test customers, orders, and future conversations. Re-registering a historical test phone is allowed.
- Paths in this module are redacted in logs (including invalid attempts); raw request bodies and persistence errors are never logged.

#### Integration Contracts for Future Bot & Purge Jobs

- Future WhatsApp ingestion (HT-14) must reuse `normalizePhone`, preserve existing customer classification, and check `TestPhone` before creating a new `Customer`.
- Removing a `TestPhone` entry never converts a historical test customer into a real customer.
- Concurrent `TestPhone` registration and `Customer` creation must share an atomic protocol once external bot ingestion is added.
- Future test-data purge (`HT-16`) must consider identity reservation implications when deleting historical test `Customer` rows.

---

## 7. Orders, Editing & Payments Engine (Done)

`src/modules/orders/` is the transactional core of the backend. The production model **decouples operational fulfillment (`Order.status`) from payment state (`Order.paymentStatus`)**, supporting orders created with or without upfront payment and split/partial payments.

### Operational State Machine (`order-state-machine.ts`)

```text
PENDING -> IN_PREPARATION -> READY -> DELIVERED
   ▲            │  ▲           │
   └────────────┘  └───────────┘  (kitchen rollbacks)
   └────────────┴──────────────┴──> CANCELLED (any non-terminal state)
```

| From                                 | To               | Required Permission      | Timestamp / Guard                                                                                           |
| ------------------------------------ | ---------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `PENDING`                            | `IN_PREPARATION` | `orders:advance_kitchen` | Sets `preparationStartedAt`                                                                                 |
| `IN_PREPARATION`                     | `READY`          | `orders:advance_kitchen` | Sets `readyAt`                                                                                              |
| `READY`                              | `IN_PREPARATION` | `orders:advance_kitchen` | Kitchen rollback (no timestamp change)                                                                      |
| `IN_PREPARATION`                     | `PENDING`        | `orders:advance_kitchen` | Kitchen rollback (no timestamp change)                                                                      |
| `READY`                              | `DELIVERED`      | `orders:deliver`         | Sets `deliveredAt`                                                                                          |
| `PENDING`, `IN_PREPARATION`, `READY` | `CANCELLED`      | `orders:cancel`          | Sets `cancelledAt`; requires `reason` (5–200 chars) and `refundConfirmed: true` if confirmed payments exist |

- `orders.repository.ts` is the **single writer** for `Order.status`. Transitions run inside `Serializable` transactions, update timestamps, record `OrderStatusHistory`, and map transaction conflicts to `409 STATE_CONFLICT`.
- System actors (`type: 'system'`) can execute only transitions explicitly declared in `allowedTransitions`; otherwise `403 SYSTEM_TRANSITION_NOT_ALLOWED`.
- Post-commit events (`order.status_changed`, `order.removed`) are emitted via `orders.events.ts`. Listener exceptions are caught and logged without failing the committed transition.

### Order Creation (`orders/creation/`)

- Supports POS (`source: 'POS'`) and future external channels (`source: 'WHATSAPP'`, etc.).
- Validates optional `eventId` (must exist and be `ACTIVE`), merges duplicate `productId` lines, verifies every product exists and is `isActive` (and, for WhatsApp orders, `availableOnWhatsApp`), enforces scheduling limits (max 30 days ahead; minimum prep time enforced for non-POS channels), and computes `subtotal`, `deliveryFee`, and `total` in integer cents.
- Optionally accepts `initialPayments` (rejecting totals exceeding order balance with `422 PAYMENT_EXCEEDS_BALANCE`) and `initialStatus`.

### Partial Editing (`orders/editing/`)

- `PATCH /orders/:id` updates logistics, customer fields, and/or items on non-terminal orders without altering `Order.status`.
- Rejects empty payloads (`422`), prevents reducing `total` below already-confirmed payments, recalculates `paymentStatus`, and records an `OrderAuditLog` entry inside a `Serializable` transaction.

### Split & Partial Payments (`orders/payments/`)

- `POST /orders/:id/payments` records 1 to 10 confirmed payments atomically in integer cents under `Serializable` isolation.
- Rejects `CANCELLED` orders (`422 ORDER_CANCELLED_NO_PAYMENT`), fully paid orders (`422 ORDER_ALREADY_PAID`), and overpayments (`422 PAYMENT_EXCEEDS_BALANCE`).
- Transitions `Order.paymentStatus` to `PARTIALLY_PAID` or `PAID` (setting `paidAt` on full settlement).

### Permission-Scoped Queries (`orders/queries/`)

- `GET /orders` and `GET /orders/:id` enforce `DataScope` (`isTest`).
- Without `orders:view_financials`, callers only see active operational statuses (`PENDING`, `IN_PREPARATION`, `READY`) and all financial fields (`subtotal`, `total`, `deliveryFee`, `payments`, and `PAYMENT_VOIDED` audit logs) are omitted.

---

## 8. Implemented API Surface (Done)

Paths are backend-internal (frontend prepends `/api`).

| Module        | Key Routes                                                                                                                             | Access / Permission                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `health`      | `GET /health`                                                                                                                          | Public                                                                                             |
| `push`        | `GET /push/config`, `POST/DELETE /push/subscriptions`                                                                                  | `authenticate` (any staff member; recipients are filtered on send)                                 |
| `storefront`  | `GET /storefront`                                                                                                                      | Public (own rate limit, 60 s cache)                                                                |
| `auth`        | `POST /auth/login`, `/auth/refresh`, `/auth/logout`; `GET /auth/me`                                                                    | Public / `authenticate`                                                                            |
| `users`       | `GET/POST /users`, `PATCH /users/:id`, `GET /users/roles`                                                                              | `users:manage`                                                                                     |
| `test-phones` | `GET/POST /test-phones`, `PATCH/DELETE /test-phones/:phone`                                                                            | `dev:access`                                                                                       |
| `customers`   | `GET /customers`, `GET /customers/:phone`                                                                                              | `customers:view`                                                                                   |
| `catalog`     | `GET /menu`; Categories & Products CRUD + image upload                                                                                 | `orders:create` / `products:manage`                                                                |
| `events`      | `GET/POST /events`, `GET/PATCH /events/:id`                                                                                            | `orders:view` / events permissions                                                                 |
| `orders`      | `GET/POST /orders`, `GET /orders/cancellation-context`, `GET/PATCH /orders/:id`, `POST /orders/:id/cancel`, `/transition`, `/payments` | `orders:view`, `orders:create`, `orders:edit`, `orders:cancel`, `payments:confirm`, per-transition |

---

## 9. Subsystems Added After the Core POS Baseline (Done)

Details, rules and contracts live in each module's `README.md`.

- **Realtime KDS (`kds`):** `POST /kds/stream-ticket` issues a single-use short-lived ticket; `GET /kds/stream?ticket=...` streams `order.status_changed` / `order.removed` filtered by `DataScope` and stripped of financials. Heartbeats plus a client fallback refetch cover dropped connections.
- **WhatsApp (`whatsapp`, `bot`):** `GET/POST /webhooks/whatsapp` verifies `X-Hub-Signature-256` in constant time, answers fast and deduplicates by `waMessageId`. A guided flow (buttons, lists, native cart) takes most orders; Gemini handles free text through Zod-validated tools and never prices anything itself. Messages from one phone are processed in order.
- **Inbox and handoff (`bot/inbox`):** staff take over a conversation, reply inside Meta's 24 h window and hand it back.
- **Online payments (`online-payments`):** payment links through Wompi; the webhook is verified and the transaction is re-read from the gateway before an order is marked paid. A simulated checkout serves local development and, with `TEST_PAYMENT_GATEWAY=fake`, test orders in production (real orders are refused).
- **Bank transfers (`transfer-payments`):** the customer sends the proof in WhatsApp; only its media id is stored and staff open it streamed from Meta. Confirming a full payment releases the order to the kitchen and returns the chat to the bot. Unpaid orders get one reminder and expire at the end of the payment window.
- **Background jobs:** in-process interval jobs (link expiry, transfer reminders and expiry). `pg-boss` is planned before running more than one instance.
- **Hosting note:** the Render Free plan sleeps when idle; move to **Starter** before real customers rely on the bot.

---

## 10. Environments, Deployment & Testing

- **Environments:** Local (Docker Postgres 17, see [`local-db.md`](../operations/local-db.md)) and Production (Render + Supabase, see [`deployment.md`](../operations/deployment.md)). No staging environment.
- **CI/CD:** GitHub Actions (`v5`) runs formatting, linting, typecheck, tests, build, clean Postgres 17 migrations + `verify_init.sql` on PRs, and deploys to `main` via `prisma migrate deploy` -> `db:sync-rbac` -> Render deploy hook -> `/health` SHA poll.
- **Testing:** Unit and HTTP tests run with fakes without a database. PostgreSQL integration tests against a local `naticake_test` are planned.

---

## 11. Risks & Mitigations

| Risk                                                  | Mitigation                                                                                                       |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Test and real data mixing                             | `DataScope` (`AsyncLocalStorage`) + repository filters + PostgreSQL trigger + isolation tests                    |
| Double clicks / concurrent order or payment mutations | `Serializable` transactions + `409 STATE_CONFLICT` mapping                                                       |
| Last administrator lockout                            | Guard preventing deactivation or role change of the last active `ADMIN`                                          |
| Phone numbers leaking into logs                       | Fail-closed Pino sanitizer + phone masking (`shared/logger/mask.ts`)                                             |
| Broken migration reaching production                  | CI applies migrations + `verify_init.sql` on clean Postgres 17 before merge; migrations stay backward-compatible |
| WhatsApp number ban                                   | Meta Cloud API only; strict 24 h window & approved templates                                                     |
| LLM hallucinating prices or products                  | Closed menu enforced by Zod-validated tools and server-side DB pricing                                           |
| Duplicate Meta webhooks                               | Unique `waMessageId` constraint + immediate `200` response                                                       |
| Lost SSE connection in kitchen                        | 25 s heartbeats + 30 s periodic fallback refetch                                                                 |
| Render Free sleep breaking webhooks/jobs              | Upgrade to Render Starter plan before enabling Phase 4 (Bot)                                                     |
