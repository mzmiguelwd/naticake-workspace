# Product Backlog Archive — Core POS Baseline

Historical record of stories and capabilities delivered, tested, and deployed in the **core POS baseline** (M1 and core M2, before the first public release `v1.0.0`) (568 automated tests passing: 518 backend + 50 frontend).

| ID           | Title                                          | Epic  | Implementation Notes                                                                                                                      |
| ------------ | ---------------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **HT-01**    | Project initialization & Zod env validation    | EP-01 | Node 24, strict TypeScript, `/health` returning `{ status, version }`                                                               |
| **HT-02**    | Initial Prisma migration & SQL integrity rules | EP-01 | CHECKs, `isTest` trigger, partial index, RLS, `verify_init.sql`                                                                     |
| **HT-03**    | Centralized error handling & Pino logging      | EP-01 | `AppError`, `requestId`, fail-closed sanitizer & phone masking                                                                      |
| **HT-04**    | CI/CD Pipeline                                 | EP-01 | GitHub Actions `v5`, disposable Postgres 17 + `verify_init.sql`, `db:sync-rbac`, Render hook (`&ref=${GITHUB_SHA}`), `/health` poll |
| **HT-05**    | Idempotent RBAC seed & deploy sync             | EP-02 | `prisma/seed.ts` + automated `prisma/sync-rbac.ts`                                                                                  |
| **HU-01**    | Staff login                                    | EP-02 | Argon2, HS256 JWT (15 min), HttpOnly refresh cookie, 5-attempt rate limit                                                           |
| **HU-02**    | Session renewal & logout                       | EP-02 | Token rotation, 10 s grace window, reuse detection, `Origin` check                                                                  |
| **HT-06**    | Auth middleware & permission cache             | EP-02 | `authenticate`, `requirePermission`, 60 s cache, `ADMIN` bypass                                                                     |
| **HT-07**    | HTTP hardening                                 | EP-02 | `helmet`, `TRUST_PROXY_HOPS`, global & route rate limits, no-CORS `/api` proxy                                                      |
| **HT-08**    | PWA shell, permission navigation & states      | EP-02 | In-memory Zustand `authStore`, `GET /auth/me`, lazy-loaded routes (`React.lazy` + `Suspense`), PWA manifest                         |
| **HU-03**    | Staff user management                          | EP-02 | CRUD, pagination, last-admin protection (`409 LAST_ADMIN`), token revocation on disable/role change                                 |
| **HT-09**    | Request context (`AsyncLocalStorage`)          | EP-03 | `shared/context/` + `getDataScope()`                                                                                                |
| **HT-10**    | `isTest` data isolation                        | EP-03 | Repository-enforced `DataScope`, `404` cross-scope responses, ESLint raw SQL restriction                                            |
| **HU-04**    | Sandbox mode for `DEV`                         | EP-03 | Derived strictly from `SystemRole.DEV` (no client toggle)                                                                           |
| **HU-05**    | Test phones registry                           | EP-03 | `modules/test-phones` + `/dev` UI + `normalizePhone` + `classifyPhone()`                                                            |
| **HU-06**    | Catalog categories & products CRUD             | EP-04 | Closed menu, `local` & `supabase` image storage drivers                                                                             |
| **HU-07**    | Active menu endpoint (`GET /menu`)             | EP-04 | Active products grouped by category                                                                                                 |
| **HU-08**    | Customer auto-creation & normalization         | EP-05 | `shared/phone/normalizePhone`, idempotent `findOrCreate`                                                                            |
| **HU-09**    | Customer search & history                      | EP-05 | `GET /customers`, `GET /customers/:phone`                                                                                           |
| **HT-11**    | Order state machine                            | EP-06 | `order-state-machine.ts`, `Serializable` transactions, kitchen rollbacks, `orders.events.ts`                                        |
| **HU-10**    | Manual POS order creation                      | EP-06 | `orders/creation/`, integer-cent arithmetic, optional `initialPayments`, `initialStatus`, and `eventId`                             |
| **HU-11**    | Order list & detail                            | EP-06 | `orders/queries/`, financial stripping when `orders:view_financials` is absent                                                      |
| **HU-12**    | Order cancellation                             | EP-06 | `GET /orders/cancellation-context`, mandatory reason (5–200 chars), refund confirmation                                             |
| **HU-13**    | Order delivery transition                      | EP-06 | `READY -> DELIVERED` (`orders:deliver`)                                                                                             |
| **HU-14/15** | Split & partial order payments (POS)           | EP-07 | `orders/payments/` (`UNPAID`, `PARTIALLY_PAID`, `PAID`) in integer cents under `Serializable` isolation                             |
| **Extra**    | Partial order editing & audit log              | EP-06 | `PATCH /orders/:id` (`orders/editing/`) recording `OrderAuditLog` without altering `Order.status`                                   |
| **Extra**    | Sales events management                        | Extra | `modules/events` (`ACTIVE` / `CLOSED`) + `/events` and `/events/:id` frontend views                                                 |

## Key Architectural Evolutions Captured in the Core POS Baseline

1. **Decoupled Fulfillment & Payments:** `Order.status` (`PENDING`, `IN_PREPARATION`, `READY`, `DELIVERED`, `CANCELLED`) was decoupled from `Order.paymentStatus` (`UNPAID`, `PARTIALLY_PAID`, `PAID`), enabling POS workflows with partial or deferred payments while preserving strict integer-cent accounting.
2. **Always-On Sandbox for `DEV`:** Instead of a client-toggled `/sandbox/enable` switch, `DEV` users always operate with `isTest = true` derived server-side from `SystemRole.DEV`.
3. **Automated CI Postgres Verification & Deploy RBAC Sync:** Pull requests run migrations and `verify_init.sql` against a clean Postgres 17 container, and production deploys run `db:sync-rbac` automatically after `prisma migrate deploy`.
