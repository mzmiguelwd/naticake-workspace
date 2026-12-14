# Backend & Platform Roadmap

Task status and open decisions. Everything marked done ships in `v1.0.0`, the first production release (December 2026); phases 0–2 were first delivered as the internal core POS baseline. Architecture details live in [`docs/architecture/backend.md`](../architecture/backend.md). Update this file in the same pull request that completes a task.

---

## Phase 0 — Foundations (Done)

- [x] Monorepo TypeScript (`strict: true`), ESLint, Prettier, scripts, `npm run check`
- [x] Zod environment validation (`config/env.ts`)
- [x] Initial Prisma migration with CHECKs, partial KDS index, `isTest` trigger, and RLS
- [x] `verify_init.sql` integrity checks
- [x] Idempotent seed (`prisma/seed.ts`) and deploy-time RBAC sync (`prisma/sync-rbac.ts`)
- [x] Global error handler, `requestContext`, and fail-closed Pino logger with phone masking
- [x] `health` module reporting `{ status, version }`
- [x] CI/CD (`v5` actions): format, lint, typecheck, test, build, clean Postgres 17 migrations + `verify_init.sql`, `db:sync-rbac`, Render deploy hook (`&ref=${GITHUB_SHA}`), `/health` version poll

## Phase 1 — Security Core & Sandbox Isolation (Done)

- [x] HTTP hardening: `trust proxy`, `helmet`, global & route rate limiting, `Origin` validation on cookie routes
- [x] Auth: Argon2 login, rotated HttpOnly refresh tokens (10 s grace window + reuse detection), logout, `GET /auth/me`
- [x] `AsyncLocalStorage` request context & `DataScope` (`isTest`) isolation
- [x] `authenticate`, `requirePermission`, and 60 s in-memory permission cache
- [x] Staff management (`users` module) with last-admin protection and token revocation
- [x] `TestPhone` registry (`test-phones` module) + `/dev` sandbox UI
- [x] Isolation, auth, and permission test suites

## Phase 2 — Core Business & POS (Done)

- [x] Catalog (categories, products, `/menu`, local & Supabase Storage image uploads)
- [x] Customers (`normalizePhone`, `findOrCreate`, search & history)
- [x] Sales events (`events` module: `ACTIVE` / `CLOSED`, `/events` & `/events/:id`)
- [x] Orders: decoupled `Order.status` state machine (`PENDING -> IN_PREPARATION -> READY -> DELIVERED`, kitchen rollbacks, `CANCELLED`) under `Serializable` transactions
- [x] Orders: creation (`creation/`), partial editing with `OrderAuditLog` (`editing/`), and permission-scoped queries (`queries/`)
- [x] Payments: split & partial confirmed payments in integer cents (`UNPAID | PARTIALLY_PAID | PAID`)
- [x] Frontend PWA with route-level lazy loading (`React.lazy` + `Suspense`)

---

## Phase 3 — Realtime Kitchen (KDS) (Done — EP-08)

- [x] KDS queue endpoint (`GET /kds/queue`) aligned with decoupled `Order.status`
- [x] SSE hub (`POST /kds/stream-ticket`, `GET /kds/stream`) with heartbeat and `DataScope` filtering
- [x] Post-commit `orders.events.ts` (`order.status_changed`, `order.removed`) wired to SSE broadcasts
- [x] KDS responses stripped of financial data and phone numbers; `kds:view` opens Cocina
- [x] Frontend live updates, fallback refetch and reconnecting banner

## Phase 4 — WhatsApp Bot, Payments & Inbox (Done — EP-09)

- [x] Meta Cloud API webhook (`GET/POST /webhooks/whatsapp`) with HMAC-SHA256 verification and idempotent `waMessageId`
- [x] Guided ordering flow (buttons, lists, native WhatsApp cart) and the LLM fallback (Gemini, Zod-validated tools, per-phone queue, burst grouping)
- [x] Online payment links (Wompi, webhook re-read from the gateway); simulated checkout for local development and for test orders in production
- [x] Bank transfers with the proof kept in WhatsApp (only its media id is stored), verified from the chat (`PENDING -> CONFIRMED / REJECTED`), reminders and expiry
- [x] Products sold only at the store (`availableOnWhatsApp`)
- [x] Push notifications for the staff when a transfer proof arrives (Web Push; iPhone needs the installed app)
- [x] Public menu on the home page (`/`): photos, prices, combos, open now, location and order on WhatsApp
- [x] Bot asks a first-time customer's name before the summary (saved with an audit entry)
- [x] Fortune cookie notes of the public page editable in Settings
- [ ] Move the bot from Meta's test number to the shop's own number (production links point to the shop's WhatsApp, attended by hand, meanwhile)
- [x] `HANDOFF` inbox with staff replies inside Meta's 24 h window
- [ ] Upgrade Render `naticake-backend` from Free to **Starter** (always-on process) before real customers use the bot
- [ ] `pg-boss` job queue before running more than one API instance (jobs are in-process today)
- [ ] Meta-approved templates to message customers outside the 24 h window (ready notice, payment reminders)

## Phase 5 — Reports, Maintenance & Polish

- [x] Sales report (`GET /reports/sales`)
- [x] Customer retention report (`GET /reports/retention`)
- [x] Preparation time metrics (`GET /reports/preparation-times`)
- [x] Security headers on the frontend (Vercel) and the API (`helmet`)
- [x] Enforce the frontend Content Security Policy (report-only first; no violations on the live site)
- [ ] Scheduled `maintenance.purge-test-data` job
- [ ] Observability & basic alerts (error tracking, external `/health` monitor, webhook abuse alerts)
- [x] `TRUST_PROXY_HOPS=4` behind Vercel + Render, measured from `forwardedHops` in the request logs on the first deploy
- [x] Login limited per username as well as per IP and username
- [x] Privacy policy at `/privacidad` (Ley 1581 de 2012), reachable by URL and not linked for now; the bot can link it from its greeting (`PRIVACY_POLICY_URL`, off)
- [ ] Decide where the bot shows the privacy policy (greeting, order confirmation or on request)
- [x] App error screen that reloads once when a newer version replaced the open one

## Later (Product Phase 2)

- [ ] Role & permission management screen (`roles:manage`; roles are managed by the seed today)
- [ ] Activate the Wompi account (the integration is built: only the keys are missing)
- [ ] Replace the placeholder legal name, NIT and contact details of the privacy policy (`PRIVACY_CONTROLLER`) with the client's

---

## Infrastructure & Database Improvements

- [ ] Integration test suite executing against local `naticake_test` Postgres (real constraint & concurrency verification)
- [ ] Foreign key for `refresh_tokens.replacedById`
- [x] Indexes on `orders.chatSessionId`, `orders.createdById`, `payments.confirmedById`, `order_status_history.changedById`, `chat_messages.sentById`
- [ ] Configure `pg` connection pool limits (max size, idle/connect timeouts) and pool error handlers in `shared/db`
- [ ] Review `orders_kds_idx` partial index vs `orders_isTest_status_scheduledFor_idx` once `GET /kds/queue` queries are finalized
- [ ] Read-only production verification script (structure, RLS, indexes, trigger) safe to run once real orders exist (since `verify_init.sql` refuses to run with live orders)
- [ ] Enhance `verify_init.sql` to catch non-`check_violation` errors with diagnostics instead of aborting
- [ ] Mechanism to safely retire deprecated permissions from the database catalog

---

## Open Decisions

- **Retention Policy:** `TEST_DATA_RETENTION_DAYS` (default 30) and chat conversation retention.
- **Tax / VAT:** Whether prices include VAT or must be itemized in orders and reports.
- **Refund Policy:** Operational rules for refunds on cancelled paid orders.
- **Database Trigger Coverage:** `orders`, `chat_sessions` and `payment_links` reject an `isTest` mismatch; decide whether to guard `customers.isTest` updates as well.
- **Runtime `DIRECT_URL`:** Decide whether `DIRECT_URL` should remain required at runtime (only the Prisma CLI needs it).

### Resolved

- **Business parameters:** opening hours, exceptions, delivery message, time to pay and transfer instructions are edited by the Admin in Ajustes.
- **WhatsApp payment release:** WhatsApp orders reach the kitchen only when fully paid.
- **LLM provider:** Gemini (`gemini-flash-latest` with fallbacks), behind a provider-agnostic interface.
- **Database CHECKs:** money, quantities, dates and settings ranges are enforced in SQL as well as in the services.
