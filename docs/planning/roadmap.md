# Backend & Platform Roadmap

Task status and open decisions. Architecture details live in [`docs/architecture/backend.md`](../architecture/backend.md). Update this file in the same pull request that completes a task.

---

## Phase 0 — Foundations (Done — `v1.0.0`)

- [x] Monorepo TypeScript (`strict: true`), ESLint, Prettier, scripts, `npm run check`
- [x] Zod environment validation (`config/env.ts`)
- [x] Initial Prisma migration with CHECKs, partial KDS index, `isTest` trigger, and RLS
- [x] `verify_init.sql` integrity checks
- [x] Idempotent seed (`prisma/seed.ts`) and deploy-time RBAC sync (`prisma/sync-rbac.ts`)
- [x] Global error handler, `requestContext`, and fail-closed Pino logger with phone masking
- [x] `health` module reporting `{ status, version }`
- [x] CI/CD (`v5` actions): format, lint, typecheck, test, build, clean Postgres 17 migrations + `verify_init.sql`, `db:sync-rbac`, Render deploy hook (`&ref=${GITHUB_SHA}`), `/health` version poll

## Phase 1 — Security Core & Sandbox Isolation (Done — `v1.0.0`)

- [x] HTTP hardening: `trust proxy`, `helmet`, global & route rate limiting, `Origin` validation on cookie routes
- [x] Auth: Argon2 login, rotated HttpOnly refresh tokens (10 s grace window + reuse detection), logout, `GET /auth/me`
- [x] `AsyncLocalStorage` request context & `DataScope` (`isTest`) isolation
- [x] `authenticate`, `requirePermission`, and 60 s in-memory permission cache
- [x] Staff management (`users` module) with last-admin protection and token revocation
- [x] `TestPhone` registry (`test-phones` module) + `/dev` sandbox UI
- [x] Isolation, auth, and permission test suites

## Phase 2 — Core Business & POS (Done — `v1.0.0`)

- [x] Catalog (categories, products, `/menu`, local & Supabase Storage image uploads)
- [x] Customers (`normalizePhone`, `findOrCreate`, search & history)
- [x] Sales events (`events` module: `ACTIVE` / `CLOSED`, `/events` & `/events/:id`)
- [x] Orders: decoupled `Order.status` state machine (`PENDING -> IN_PREPARATION -> READY -> DELIVERED`, kitchen rollbacks, `CANCELLED`) under `Serializable` transactions
- [x] Orders: creation (`creation/`), partial editing with `OrderAuditLog` (`editing/`), and permission-scoped queries (`queries/`)
- [x] Payments: split & partial confirmed payments in integer cents (`UNPAID | PARTIALLY_PAID | PAID`)
- [x] Frontend PWA with route-level lazy loading (`React.lazy` + `Suspense`)

---

## Phase 3 — Realtime Kitchen (KDS) (Next)

- [ ] KDS queue endpoint (`GET /kds/queue`) aligned with decoupled `Order.status`
- [ ] SSE hub (`POST /kds/stream-ticket`, `GET /kds/stream`) with 25 s heartbeat and `DataScope` filtering
- [ ] Wire post-commit `orders.events.ts` (`order.status_changed`, `order.removed`) to SSE broadcasts
- [ ] KDS responses strictly stripped of financial data and phone numbers without `orders:view_financials`
- [ ] Frontend KDS live updates + 30 s fallback refetch + reconnecting banner (`EC-07`)

## Phase 4 — WhatsApp Bot & Background Jobs

- [ ] Upgrade Render `naticake-backend` from Free to **Starter** (always-on process)
- [ ] `pg-boss` job queue & cron scheduler (`pgboss` schema, retries, graceful shutdown)
- [ ] Meta Cloud API webhook (`GET/POST /webhooks/whatsapp`) with HMAC-SHA256 verification & idempotent `waMessageId`
- [ ] LLM orchestrator (`LlmProvider`, serialized per-phone lock, 2 s burst grouping, Zod-validated tools)
- [ ] WhatsApp payment proof upload (private Supabase bucket + 5 min signed URLs) & POS verification (`PENDING -> CONFIRMED / REJECTED`)
- [ ] `HANDOFF` inbox & human messaging within Meta's 24 h window
- [ ] Meta-approved `pedido_listo` template and `bot.notify-ready` job

## Phase 5 — Reports, Maintenance & Polish

- [ ] Sales report (`GET /reports/sales`)
- [ ] Customer retention report (`GET /reports/retention`)
- [ ] Preparation time metrics (`GET /reports/preparation-times`)
- [ ] Scheduled `maintenance.purge-test-data` job
- [ ] Observability & basic alerts (error tracking, external `/health` monitor, dead-letter queue & webhook abuse alerts)
- [ ] Security review (production `TRUST_PROXY_HOPS` measurement, rate limits, headers, secrets)

## Later (Product Phase 2)

- [ ] Role & permission management screen (`roles:manage`)
- [ ] Automated payment gateway integration (e.g. Wompi webhook)

---

## Infrastructure & Database Improvements

- [ ] Integration test suite executing against local `naticake_test` Postgres (real constraint & concurrency verification)
- [ ] Foreign key for `refresh_tokens.replacedById`
- [ ] Indexes on `orders.chatSessionId`, `orders.createdById`, `payments.confirmedById`, `order_status_history.changedById`, `chat_messages.sentById`
- [ ] Configure `pg` connection pool limits (max size, idle/connect timeouts) and pool error handlers in `shared/db`
- [ ] Review `orders_kds_idx` partial index vs `orders_isTest_status_scheduledFor_idx` once `GET /kds/queue` queries are finalized
- [ ] Read-only production verification script (structure, RLS, indexes, trigger) safe to run once real orders exist (since `verify_init.sql` refuses to run with live orders)
- [ ] Enhance `verify_init.sql` to catch non-`check_violation` errors with diagnostics instead of aborting
- [ ] Mechanism to safely retire deprecated permissions from the database catalog

---

## Open Decisions

- **Business Parameters (required before Phase 4):** `DELIVERY_FEE_DEFAULT`, `BUSINESS_HOURS`, `PAYMENT_INSTRUCTIONS`, and approved Meta `pedido_listo` template text.
- **WhatsApp Payment Release Policy:** Whether WhatsApp orders require 100% confirmed payment before appearing in KDS (channel-specific policy on top of decoupled `paymentStatus`).
- **LLM Provider & Model:** OpenAI vs. Gemini (cost, latency, and Spanish tool-calling reliability).
- **Retention Policy:** `TEST_DATA_RETENTION_DAYS` (default 30) and chat conversation retention.
- **Tax / VAT:** Whether prices include VAT or must be itemized in orders and reports.
- **Refund Policy:** Operational rules for refunds on cancelled paid orders.
- **Database CHECKs:** Whether to add SQL CHECKs for non-negative `lineTotal`, `unitPrice`, `deliveryFee`, `subtotal`, `payments.amount > 0`, `total = subtotal + deliveryFee`, and E.164 phone format—or keep them in services.
- **Database Trigger Coverage:** Currently only `orders` triggers on `isTest` mismatch; decide whether to guard `customers.isTest` updates as well.
- **Runtime `DIRECT_URL`:** Decide whether `DIRECT_URL` should remain required at runtime (only the Prisma CLI needs it).
- **Error Message Masking:** Decide whether to add a custom error serializer for `err.message` beyond the current post-serialization sanitizer.
- **Production `TRUST_PROXY_HOPS`:** Measure exact hop count behind Vercel + Render in live traffic before serving real customers.
