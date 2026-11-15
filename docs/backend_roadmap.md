# Backend roadmap

Task status and open decisions. Design and rationale live in `docs/backend_architecture.md`.
Update this file in the same pull request that completes a task.

## Phase 0 - Foundations (done)

- [x] TypeScript project, ESLint, Prettier, scripts, `npm run check`
- [x] Environment validation (Zod)
- [x] Initial Prisma migration with CHECKs, the partial KDS index, the `isTest` trigger and RLS
- [x] `verify_init.sql` integrity checks
- [x] Idempotent seed (15 permissions, 4 roles)
- [x] Error handler, request context and logger
- [x] `health` reference module with `version`
- [x] CI/CD: format, lint, typecheck, test, build, migrations, Render deploy hook, `/health` version check

## Phase 1 - Security core

- [ ] HTTP hardening: `trust proxy`, `helmet`, rate limiting, `Origin` validation on refresh
- [ ] Auth: login, refresh (with rotation), logout
- [ ] Context with `AsyncLocalStorage`
- [ ] Prisma extension for `isTest`
- [ ] `requirePermission` + permission cache
- [ ] Isolation and permission tests

## Phase 2 - Business

- [ ] Catalog (products and categories)
- [ ] Customers
- [ ] Orders + `OrderStateMachine` with history
- [ ] Payments (proof upload, confirm / reject)
- [ ] Transition and concurrency tests

## Phase 3 - Kitchen

- [ ] KDS queue endpoint
- [ ] SSE hub and events
- [ ] KDS responses by permission (no financials for Kitchen)

## Phase 4 - Bot

- [ ] Move the Render service to the Starter plan (always-on process)
- [ ] Webhook with signature verification and idempotency
- [ ] Message queue with per-conversation ordering (pg-boss)
- [ ] LLM orchestrator and tools
- [ ] `HANDOFF` and LLM failure handling
- [ ] Approved template and "order ready" job
- [ ] Test phones registry (`TestPhone`)

## Phase 5 - Reports and polish

- [ ] Sales, retention and preparation-time metrics
- [ ] `isTest` cleanup job
- [ ] Observability and basic alerts
- [ ] Security review (rate limits, secrets, headers)

## Later (product phase 2)

- [ ] Role and permission management screen
- [ ] Automatic payment gateway

## Infrastructure improvements

- [ ] CI Postgres service that applies migrations and runs `verify_init.sql`
- [ ] Decide whether the seed runs on every deploy (needs a script without `--env-file` and a workflow step)
- [ ] Integration test setup against `naticake_test`

## Database improvements (each is a new incremental migration)

- [ ] Foreign key for `refresh_tokens.replacedById`
- [ ] Indexes on `orders.chatSessionId`, `orders.createdById`, `payments.confirmedById`,
      `order_status_history.changedById`, `chat_messages.sentById`
- [ ] More CHECKs (`price >= 0`, `deliveryFee >= 0`, `amount > 0`, `total = subtotal + deliveryFee`),
      or keep them in the services
- [ ] Extend the partial KDS index if the KDS shows `READY`
- [ ] A way to retire permissions from the catalog

## Open decisions

- Should `Cashier` have `orders:view_financials`? The seed does not grant it; the old plan did.
- What can the `Dev` role do with only `sandbox:access`? It has no `orders:view` or `chats:view`.
- Strict or permissive Prisma type imports (`allowTypeImports` in `apps/backend/eslint.config.js`).
- Should `DIRECT_URL` stay required at runtime? Only the Prisma CLI needs it.
- Mask phone numbers inside `err.message` with a custom error serializer?
- `shared/db`: configurar el pool de `pg` (tamaño máximo y timeouts de conexión) y manejar los errores del pool. Relevante con el plan Free de Render y el Session pooler de Supabase.
- LLM provider (OpenAI or Gemini) and model, by cost and latency.
- Text and structure of the "order ready" template.
- Retention policy for test data (N days) and conversations.
- Whether prices include VAT and must be itemized.
- DB: CHECK de importes no negativos o positivos (`order_items.lineTotal`, `order_items.unitPrice`, `payments.amount`, `orders.deliveryFee`, `orders.subtotal`). La init solo valida `total > 0` y `quantity > 0`.
- DB: si cambia `customers.isTest` después de crear pedidos, los pedidos existentes quedan incoherentes. El trigger solo está en `orders`.
- DB: `orders_isTest_status_scheduledFor_idx` puede quedar redundante frente a `orders_kds_idx`; decidir con las consultas reales del KDS.
- DB: sin CHECK de formato E.164 en `customers.phone` y `test_phones.phone`.
- Verificación: un `verify` de solo lectura (estructura, RLS, índices, trigger) para producción cuando haya pedidos reales, porque `verify_init.sql` se niega a correr con pedidos.
- Verificación: cada prueba de `verify_init.sql` captura solo `check_violation`; capturar también otros errores para marcar `FAIL` con diagnóstico en lugar de abortar.

## HU-05 — Implementación incremental

La gestión de TestPhone está implementada en backend y `/sandbox`: alta, listado,
edición de etiqueta y retiro, con autenticación y `sandbox:access` (bypass ADMIN).
No requiere interruptor, migración ni seed. Las referencias previas a activación
manual no aplican a esta implementación: Dev trabaja siempre con datos de prueba.

Los contratos, decisiones y límites de integración con HU-08 y HT-10 se documentan
en [HU-05 — Registro de teléfonos de prueba](backend_architecture.md#hu-05--registro-de-teléfonos-de-prueba).
La clasificación del bot y la carrera con creación de clientes siguen pendientes;
no se consideran implementadas por completar este registro.

### HU-08 — Servicio interno de identidad

Se incorpora `createCustomersModule().findOrCreateCustomer(phone, name?)`, con
normalización compartida, clasificación histórica, ámbito por rol y coordinación
transaccional con el alta de TestPhone de HU-05. Contrato y límites en
`backend_architecture.md`, sección HU-08. No incorpora las consultas de HU-09, la
creación de pedidos de HU-10, el webhook HT-14 ni el aislamiento transversal HT-10.
La concurrencia física en PostgreSQL queda pendiente de verificación local autorizada.
