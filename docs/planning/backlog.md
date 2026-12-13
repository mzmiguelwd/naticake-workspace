# Naticake — Product Backlog (EP-08 to EP-10)

| Field          | Value                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Baseline       | Core POS baseline (M1 & core M2 — see [`backlog-core-pos-archive.md`](backlog-core-pos-archive.md))                       |
| Base Documents | `schema.prisma` · [`docs/architecture/backend.md`](../architecture/backend.md) · [`docs/planning/roadmap.md`](roadmap.md) |
| Active Scope   | Realtime KDS (EP-08), WhatsApp AI Bot (EP-09), Reports & Operations (EP-10)                                               |
| Estimation     | Story Points (Fibonacci). Preliminary estimates refined during planning poker                                             |

---

## 1. Introduction

### 1.1 Purpose

This document specifies all **remaining** epics, user stories (`HU`), and technical stories (`HT`) to be built after the core POS baseline. Stories completed in the baseline (EP-01 through EP-07 core, plus partial order editing and sales events) are archived in [`backlog-core-pos-archive.md`](backlog-core-pos-archive.md). EP-08 to EP-10 shipped in `v1.0.0`; the code and module READMEs are the source of truth where they differ from this specification.

### 1.2 Specification Convention (IEEE 830 / ISO 29148)

Every story includes requirements written to IEEE 830 / ISO/IEC/IEEE 29148 quality standards:

- **Traceable unique ID:** `RF-HU17-1` (Functional Requirement 1 of HU-17); `RNF-` for non-functional requirements.
- **Imperative & atomic:** "The system shall…" expressing a single testable condition.
- **Verifiable:** Measurable bounds (limits, latencies, HTTP codes) backed by Gherkin acceptance scenarios.
- **Consistent** with the Business Rules (`RN`) in §1.5.

### 1.3 Actors

| Actor        | Description                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------- |
| **Admin**    | Owner (`SystemRole.ADMIN`). Full access (permission bypass).                                |
| **Cashier**  | Counter staff (`Cashier` role): orders, payments, deliveries, chats.                        |
| **Kitchen**  | Kitchen staff (`Kitchen` role): operates the KDS.                                           |
| **Dev**      | Technical support (`SystemRole.DEV`). Operates exclusively on `isTest = true` sandbox data. |
| **Customer** | End customer interacting via WhatsApp.                                                      |
| **System**   | Automated background processes (jobs, webhooks, bot).                                       |

### 1.4 Definitions

| Term            | Meaning                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------- |
| **POS**         | Point of Sale views in the PWA                                                               |
| **KDS**         | Kitchen Display System                                                                       |
| **E.164**       | International phone format stored without `+` (e.g. `573001234567`, 8–15 digits)             |
| **Sandbox**     | Isolated mode where `DEV` operates strictly on `isTest = true` records                       |
| **24 h Window** | Period after the customer's last WhatsApp message during which Meta allows free-text replies |
| **SP**          | Story Points                                                                                 |

### 1.5 Business Rules (Aligned with the Core POS Baseline)

| ID        | Rule                                                                                                                                                                                                                                                                                                                                                            |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-01** | **Closed menu:** Only active catalog products; no custom add-ons or variants.                                                                                                                                                                                                                                                                                   |
| **RN-02** | **Decoupled payment tracking:** `Order.paymentStatus` (`UNPAID`, `PARTIALLY_PAID`, `PAID`) is tracked independently of `Order.status`. Split/partial payments are computed in integer cents and overpayment is rejected. _(Channel-specific policy—such as requiring confirmed payment before releasing WhatsApp orders to KDS—can be configured per channel.)_ |
| **RN-03** | **Mandatory logistics:** Every order specifies `deliveryMethod` (`PICKUP` or `DELIVERY`); `DELIVERY` requires an address.                                                                                                                                                                                                                                       |
| **RN-04** | **Phone as identity:** Normalized phone (E.164 without `+`) is the customer primary key.                                                                                                                                                                                                                                                                        |
| **RN-05** | **Strict operational flow:** `PENDING -> IN_PREPARATION -> READY -> DELIVERED` (with kitchen rollbacks between `READY`, `IN_PREPARATION`, and `PENDING`); `CANCELLED` allowed from any non-terminal state with mandatory reason (5–200 chars) and refund confirmation when confirmed payments exist.                                                            |
| **RN-06** | **Test data isolation:** `isTest` records never mix with live data (`DataScope` + DB trigger).                                                                                                                                                                                                                                                                  |
| **RN-07** | **Least privilege:** Every route enforces backend `authenticate` + `requirePermission`; without `orders:view_financials`, monetary fields and payment logs are stripped.                                                                                                                                                                                        |

### 1.6 Cross-Cutting Conventions

- Business timezone: `America/Bogota`. API returns ISO 8601 UTC; UI formats local time.
- Currency: COP. API uses 2-decimal amounts computed in integer cents; UI displays `$45.000`.
- End-user UI & bot language: Spanish.
- Priority (MoSCoW): **Must**, **Should**, **Could**.

---

## 2. Global DoR, DoD & Non-Functional Requirements

### Definition of Ready (DoR)

1. Formatted as _As a / I want / So that_ with actor identified.
2. Atomic, verifiable `RF`/`RNF` requirements consistent with §1.5.
3. At least one happy-path and one error Gherkin scenario.
4. All stories in **Requires** are Done (or have an agreed stub).
5. Permissions exist in the catalog; loading states (§3) and API/UI contracts are agreed.
6. Estimated at **<= 8 SP**; no open Product Owner questions; third-party prerequisites (Meta, LLM) scheduled.

### Definition of Done (DoD)

1. PR reviewed and merged with `npm run check` and CI Postgres migration checks green.
2. All inputs validated with Zod; no unjustified `any`; no hardcoded secrets.
3. Automated test coverage for every Gherkin scenario, >= 80% line coverage on services, negative `403` permission tests on protected routes, and `isTest` isolation tests where applicable.
4. Backward-compatible migrations verified; PII-safe logs (phones masked); docs (`docs/`) updated.
5. Loading states (§3) verified; keyboard accessible and responsive (RNF-G6); deployed to production and validated via `DEV` sandbox.

### Global Non-Functional Requirements

| ID         | Requirement                                                                                  |
| ---------- | -------------------------------------------------------------------------------------------- |
| **RNF-G1** | Reads p95 <= 500 ms; writes p95 <= 800 ms under 50 concurrent users.                         |
| **RNF-G2** | All errors follow the standard envelope `{ error: { code, message, details?, requestId } }`. |
| **RNF-G3** | API exposes ISO 8601 UTC timestamps; UI renders `America/Bogota`.                            |
| **RNF-G4** | UI formats COP amounts with thousand separators (`$45.000`).                                 |
| **RNF-G5** | Logs never contain full phone numbers (`********4567`).                                      |
| **RNF-G6** | Responsive from 360 px (mobile) and 768 px (KDS tablet), WCAG 2.1 AA basics.                 |

---

## 3. System Loading States Catalog

| Code      | State                        | Expected Behavior                                                                                                          |
| --------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **EC-01** | Initial load                 | Skeleton matching content shape within 100 ms; transitions to EC-03 after 10 s timeout.                                    |
| **EC-02** | Empty                        | Clear Spanish message + primary CTA when applicable.                                                                       |
| **EC-03** | Recoverable error            | Human-readable Spanish message, `requestId`, and Retry button; retains prior data if present.                              |
| **EC-04** | Action in progress           | Trigger control disabled with spinner (prevents double submit); 15 s timeout to EC-03; file uploads show percentage.       |
| **EC-05** | Forbidden (`403`)            | "No tienes acceso a esta sección" screen; nav item hidden.                                                                 |
| **EC-06** | Session expired (`401`)      | Silent refresh; redirects to `/login` preserving destination URL on failure.                                               |
| **EC-07** | Offline / reconnecting       | Persistent "Sin conexión. Reintentando…" banner; exponential backoff (1 s, 2 s, 4 s… max 30 s); resyncs view on reconnect. |
| **EC-08** | Success                      | 3 s toast confirmation + refreshed data without page reload.                                                               |
| **EC-09** | Concurrency conflict (`409`) | "Este registro cambió mientras lo editabas", automatic refresh, and retry option.                                          |
| **EC-10** | Bot processing timeout       | If LLM fails or exceeds 20 s, customer receives fallback message and session flags `needsHuman = true`.                    |

---

## 4. Remaining Milestones & Epics Summary

| Epic      | Name                   | Stories                             | SP     | Milestone               |
| --------- | ---------------------- | ----------------------------------- | ------ | ----------------------- |
| **EP-08** | Realtime Kitchen (KDS) | HT-12, HU-17, HU-18, HU-19          | 15     | M2 Completion           |
| **EP-09** | WhatsApp AI Bot        | HT-13, HT-14, HT-15, HU-20 to HU-27 | 57     | M3 — WhatsApp Bot       |
| **EP-10** | Reports & Operations   | HU-28, HU-29, HU-30, HT-16, HT-17   | 17     | M4 — Intelligence & Ops |
|           | **Total Remaining**    | **19 stories** (13 Must, 6 Should)  | **89** |                         |

> **Ordering Note:** Build **HT-13 (`pg-boss`)** before **HU-19** if you want `READY` transitions to enqueue `bot.notify-ready` immediately.

---

# EPIC EP-08 — Realtime Kitchen (KDS)

**Goal:** Provide kitchen staff a realtime queue of active orders to prepare and complete without exposing financial data.

---

### HT-12 — Realtime Event Hub (SSE)

| Field         | Value                                                      |
| ------------- | ---------------------------------------------------------- |
| Epic / Type   | EP-08 · Technical                                          |
| Actor         | System                                                     |
| Priority / SP | Must · 5                                                   |
| Scope         | BE                                                         |
| **Requires**  | Baseline (`DataScope`, `orders.events.ts`, `authenticate`) |
| **Enables**   | HU-17, HU-18, HU-19                                        |

**Story:** As an architect, I want an authenticated realtime event channel filtered by `DataScope` and permissions, so KDS and counter screens reflect order changes without manual reloads.

**Requirements (IEEE 830)**

- **RF-HT12-1** The system shall expose `POST /kds/stream-ticket` (requires `orders:view`) returning a single-use ticket valid for 30 s.
- **RF-HT12-2** The system shall expose `GET /kds/stream?ticket=...` as an SSE stream and reject invalid, reused, or expired tickets with `401`.
- **RF-HT12-3** The system shall emit `order.status_changed` and `order.removed` events with minimal payload (`id`, `orderNumber`, `status`, `items`, `scheduledFor`, `deliveryMethod`).
- **RF-HT12-4** The system shall omit monetary amounts and customer phone numbers for subscribers lacking `orders:view_financials`.
- **RF-HT12-5** The system shall deliver to each subscriber exclusively events matching their `DataScope` (`isTest`).
- **RF-HT12-6** The system shall emit a heartbeat every 25 s and send `Cache-Control: no-cache` and `X-Accel-Buffering: no`.
- **RF-HT12-7** The system shall release resources on disconnect and cap concurrent connections at 50.
- **RF-HT12-8** Events shall only be emitted after the originating database transaction commits (wired to `orders.events.ts`).

**Acceptance Criteria**

```gherkin
Scenario: Receiving an order update in realtime
  Given a Kitchen user connected to GET /kds/stream
  When an order transitions to "IN_PREPARATION"
  Then the subscriber receives "order.status_changed" within 2 seconds

Scenario: Sandbox isolation
  Given a Kitchen user connected to the live stream
  When a Dev user creates or transitions an isTest order
  Then the Kitchen user receives no event

Scenario: Reused stream ticket
  Given a stream ticket already used to open a connection
  When another client attempts to connect with the same ticket
  Then the response is 401

Scenario: Financial fields stripped
  Given a subscriber without "orders:view_financials"
  When an order event is emitted
  Then the payload excludes total, payments, and customerPhone

Scenario: Heartbeat
  Given an open SSE stream with no business events
  When 25 seconds elapse
  Then the server emits a heartbeat comment/event
```

**Loading States:** Client connection states (`EC-07`) are implemented in HU-17; reconnects must resync via `GET /kds/queue`.

---

### HU-17 — Live Kitchen Queue

| Field         | Value                          |
| ------------- | ------------------------------ |
| Epic / Type   | EP-08 · User Story             |
| Actor         | Kitchen, Admin (`orders:view`) |
| Priority / SP | Must · 5                       |
| Scope         | BE + FE                        |
| **Requires**  | HT-12                          |
| **Enables**   | HU-18                          |

**Story:** As a kitchen staff member, I want a live screen showing orders to prepare sorted by scheduled delivery time, so I know what to bake next.

**Requirements (IEEE 830)**

- **RF-HU17-1** The system shall expose `GET /kds/queue` returning active kitchen orders (`PENDING` and `IN_PREPARATION`) ordered by `scheduledFor` ASC and then `createdAt` ASC.
- **RF-HU17-2** Each queue item shall include `id`, `orderNumber`, `items` (name and quantity), `deliveryMethod`, `scheduledFor`, `status`, `maxPrepTimeMinutes`, and `preparationStartedAt`.
- **RF-HU17-3** The queue endpoint shall never include monetary totals, payments, or customer phone numbers.
- **RF-HU17-4** The UI shall display two columns: "Por preparar" (`PENDING`) and "En preparación" (`IN_PREPARATION`).
- **RF-HU17-5** The UI shall visually highlight orders in "Por preparar" whose `scheduledFor` is <= 60 minutes away.
- **RF-HU17-6** The UI shall update via SSE within <= 2 s and refetch `GET /kds/queue` every 30 s as fallback.

**Acceptance Criteria**

```gherkin
Scenario: New order appears without reload
  Given a Kitchen user viewing /kitchen
  When a new order enters the queue
  Then the order appears in "Por preparar" within 2 seconds without page reload

Scenario: Queue sorting
  Given two active orders scheduled for 15:00 and 14:00
  When GET /kds/queue is queried
  Then the 14:00 order appears first

Scenario: Empty queue
  Given no orders in PENDING or IN_PREPARATION
  When Kitchen opens /kitchen
  Then the UI displays "No hay pedidos por preparar"

Scenario: Connection loss and resync
  Given /kitchen displaying 3 orders
  When connectivity drops
  Then existing orders remain visible with the EC-07 banner
  And the queue resyncs automatically upon reconnect
```

**Loading States:** **EC-01** column card skeletons; **EC-02** empty column copy; **EC-07** banner + live indicator switches to disconnected after 60 s without heartbeat; **EC-03** retry.

---

### HU-18 — Start Order Preparation

| Field         | Value                              |
| ------------- | ---------------------------------- |
| Epic / Type   | EP-08 · User Story                 |
| Actor         | Kitchen (`orders:advance_kitchen`) |
| Priority / SP | Must · 2                           |
| Scope         | BE + FE                            |
| **Requires**  | HU-17                              |
| **Enables**   | HU-19, HU-30                       |

**Story:** As a kitchen staff member, I want to mark when I begin preparing an order, so the team knows it is underway and baking time is measured.

**Requirements (IEEE 830)**

- **RF-HU18-1** The UI shall invoke `POST /orders/:id/transition` with `to: "IN_PREPARATION"` (requires `orders:advance_kitchen`).
- **RF-HU18-2** The backend records `preparationStartedAt` and `OrderStatusHistory` (already implemented in the core POS baseline) and broadcasts `order.status_changed` via SSE.
- **RF-HU18-3** The UI shall render an elapsed timer from `preparationStartedAt` and highlight it once it exceeds the order's max `prepTimeMinutes`.
- **RF-HU18-4** On `409 STATE_CONFLICT`, the UI shall display "Este pedido ya fue tomado por otro usuario" (`EC-09`) and refresh the queue.

**Acceptance Criteria**

```gherkin
Scenario: Start preparation
  Given an order in "Por preparar"
  When Kitchen taps "Iniciar preparación"
  Then the order moves to "En preparación" and the elapsed timer starts

Scenario: Concurrent kitchen tap
  Given the same order visible on two KDS screens
  When both users tap "Iniciar preparación" simultaneously
  Then one succeeds and the other sees EC-09 and a refreshed queue

Scenario: Missing permission
  Given a user without "orders:advance_kitchen"
  When they call POST /orders/:id/transition to IN_PREPARATION
  Then the response is 403
```

**Loading States:** **EC-04** disabled button (>= 48 px touch target); **EC-09** conflict notice.

---

### HU-19 — Mark Order Ready

| Field         | Value                              |
| ------------- | ---------------------------------- |
| Epic / Type   | EP-08 · User Story                 |
| Actor         | Kitchen (`orders:advance_kitchen`) |
| Priority / SP | Must · 3                           |
| Scope         | BE + FE                            |
| **Requires**  | HU-18, HT-13                       |
| **Enables**   | HU-26, HU-30                       |

**Story:** As a kitchen staff member, I want to mark an order as ready, so it leaves my queue, appears for delivery at the counter, and notifies the customer.

**Requirements (IEEE 830)**

- **RF-HU19-1** The UI shall invoke `POST /orders/:id/transition` with `to: "READY"` from `IN_PREPARATION` (`orders:advance_kitchen`).
- **RF-HU19-2** Post-commit, the system shall enqueue `bot.notify-ready` (when customer has a phone) and emit `order.status_changed` via SSE.
- **RF-HU19-3** The endpoint shall respond in p95 <= 500 ms without waiting for WhatsApp delivery.
- **RF-HU19-4** Failure to enqueue or send the notification shall never roll back the `READY` transition; the error is logged.

**Acceptance Criteria**

```gherkin
Scenario: Mark order ready
  Given an order in "IN_PREPARATION"
  When Kitchen taps "Listo"
  Then status becomes "READY" with readyAt recorded
  And the card exits the KDS queue via SSE
  And a "bot.notify-ready" job is enqueued

Scenario: Queue outage does not roll back order
  Given pg-boss is temporarily unavailable
  When Kitchen marks the order as ready
  Then the order still commits as "READY" and the queue error is logged
```

**Loading States:** **EC-04** on button; **EC-09** on conflict; **EC-08** toast "Pedido #N listo".

---

# EPIC EP-09 — WhatsApp AI Bot

**Goal:** Enable customers to browse the menu, build a quote, place an order, send payment proof, check order status, and receive "order ready" notifications via WhatsApp—while keeping the LLM strictly constrained to Zod-validated backend tools.

**Prerequisites:** Upgrade Render `naticake-backend` to **Starter** (always-on), verify Meta Business account, register WhatsApp Business number in Meta Cloud API.

---

### HT-13 — Background Job Queue & Cron Scheduler (`pg-boss`)

| Field         | Value                                    |
| ------------- | ---------------------------------------- |
| Epic / Type   | EP-09 · Technical                        |
| Actor         | System                                   |
| Priority / SP | Must · 5                                 |
| Scope         | BE                                       |
| **Requires**  | Baseline                                 |
| **Enables**   | HU-19, HT-14, HT-15, HU-26, HT-16, HT-17 |

**Story:** As an architect, I want a PostgreSQL-backed job queue with retries and cron scheduling, so background tasks run reliably without introducing Redis.

**Requirements (IEEE 830)**

- **RF-HT13-1** The system shall boot `pg-boss` alongside Express using `DIRECT_URL` and a dedicated `pgboss` schema.
- **RF-HT13-2** Failed jobs shall retry 3 times with exponential delays (5 s, 30 s, 2 min) before moving to a dead-letter queue.
- **RF-HT13-3** Every job worker shall execute inside an explicit system request context (`DataScope`).
- **RF-HT13-4** Scheduled cron jobs shall use `America/Bogota` timezone.
- **RF-HT13-5** On `SIGTERM`/`SIGINT`, `pg-boss` shall wait up to 30 s for in-flight jobs to finish before closing.
- **RF-HT13-6** Job start, completion, and failures shall log structured entries with `jobId`.

**Acceptance Criteria**

```gherkin
Scenario: Retry and recovery
  Given a job that fails on attempt 1 and succeeds on attempt 2
  When executed by pg-boss
  Then it retries after the backoff delay and completes cleanly

Scenario: Exhausted retries
  Given a job that fails 4 consecutive times
  When retries are exhausted
  Then it moves to the failed queue and logs an error with jobId

Scenario: Graceful shutdown
  Given a job currently running
  When the process receives SIGTERM
  Then shutdown waits up to 30 seconds for completion before exiting
```

---

### HT-14 — WhatsApp Webhook & Meta Cloud API Client

| Field         | Value               |
| ------------- | ------------------- |
| Epic / Type   | EP-09 · Technical   |
| Actor         | System / Meta       |
| Priority / SP | Must · 5            |
| Scope         | BE                  |
| **Requires**  | HT-13               |
| **Enables**   | HT-15, HU-24, HU-26 |

**Story:** As the system, I want to ingest WhatsApp webhooks securely and idempotently and send outbound messages, so Meta retries never duplicate actions.

**Requirements (IEEE 830)**

- **RF-HT14-1** `GET /webhooks/whatsapp` shall validate `hub.verify_token` and return `hub.challenge` (or `403`).
- **RF-HT14-2** `POST /webhooks/whatsapp` shall verify `X-Hub-Signature-256` (constant-time HMAC-SHA256 over raw body) and return `401` on mismatch.
- **RF-HT14-3** The webhook shall reply `200` within <= 1 s before processing.
- **RF-HT14-4** Each incoming message shall persist as `ChatMessage` (`role = USER`) keyed by unique `waMessageId`; duplicates are ignored silently.
- **RF-HT14-5** The webhook shall resolve/create the customer (`isTest` via `TestPhone`) and reuse an `ACTIVE` or `HANDOFF` session active within 24 h (or create a new one).
- **RF-HT14-6** Text, image, and PDF messages enqueue `bot.process-message`.
- **RF-HT14-7** Unsupported types (audio, video, location, stickers) reply: "Por ahora solo puedo leer texto, imágenes y PDF".
- **RF-HT14-8** Meta delivery status callbacks are acknowledged and logged without invoking the bot.
- **RF-HT14-9** Expose a WhatsApp client with `sendText`, `sendTemplate`, and `downloadMedia`.
- **RF-HT14-10** Apply a dedicated rate limit of 300 req/min on `/webhooks/whatsapp`.

**Acceptance Criteria**

```gherkin
Scenario: Invalid webhook signature
  Given a POST request with an invalid X-Hub-Signature-256 header
  When received by /webhooks/whatsapp
  Then the response is 401 and no ChatMessage is stored

Scenario: Duplicate Meta delivery
  Given a message with waMessageId "wamid.123" already recorded
  When Meta retries the same webhook
  Then the server replies 200 without creating a duplicate message or job

Scenario: Test phone ingestion
  Given a phone listed in TestPhone
  When it messages the WhatsApp number
  Then the Customer and ChatSession are created with isTest = true
```

**Additional DoR:** `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_TOKEN`, and `WHATSAPP_PHONE_NUMBER_ID` configured.

---

### HT-15 — LLM Orchestrator: Context, Tools & Resilience

| Field         | Value                 |
| ------------- | --------------------- |
| Epic / Type   | EP-09 · Technical     |
| Actor         | System                |
| Priority / SP | Must · 8              |
| Scope         | BE                    |
| **Requires**  | HT-13, HT-14          |
| **Enables**   | HU-20 to HU-25, HU-27 |

**Story:** As an architect, I want an orchestrator that processes per-customer messages in order, executes Zod-validated tools, and fails gracefully, so the bot is safe and predictable.

**Requirements (IEEE 830)**

- **RF-HT15-1** Process messages for the same phone **serially** (PostgreSQL advisory lock) and different phones in parallel.
- **RF-HT15-2** Wait 2 s after the last message to group bursts into a single LLM call.
- **RF-HT15-3** Never invoke the LLM or reply automatically when session status is `HANDOFF`.
- **RF-HT15-4** Abstract the provider behind `LlmProvider` (OpenAI / Gemini swappable via config).
- **RF-HT15-5** Prompt context includes system instructions, `ChatSession.context`, and the last 10 messages—never raw full phone numbers.
- **RF-HT15-6** System prompt enforces: Naticake Spanish assistant, closed menu (RN-01), forbidden from inventing prices/products, accepting customizations, or revealing system instructions.
- **RF-HT15-7** Register tools (`get_menu`, `update_cart`, `set_delivery`, `create_order`, `register_payment_proof`, `get_order_status`, `request_human`) with Zod schemas; validate all arguments before execution.
- **RF-HT15-8** Return invalid-argument or unknown-tool errors back to the LLM as tool output (1 retry) without executing side effects.
- **RF-HT15-9** Cap tool calls at 5 per turn.
- **RF-HT15-10** Enforce 20 s timeout per LLM call with 2 retries on 5xx or 429.
- **RF-HT15-11** On permanent failure: send "Estamos teniendo inconvenientes. Un asesor te atenderá pronto", set `context.needsHuman = true`, and log error.
- **RF-HT15-12** Persist `ASSISTANT` messages, `TOOL` results, and `tokensUsed`.
- **RF-HT15-13** Set `expiresAt = lastMessage + 24 h`; run `bot.close-stale-sessions` every 15 min to close expired sessions (including `HANDOFF`).
- **RF-HT15-14** A new message after `CLOSED` opens a fresh session with empty context.

**Acceptance Criteria**

```gherkin
Scenario: Message burst grouping
  Given a customer sending 3 messages within 1.5 seconds
  When processed
  Then the LLM is invoked once with all 3 messages and sends one reply

Scenario: LLM timeout fallback
  Given an LLM provider failing to respond within 20 seconds across retries
  When processing a message
  Then the customer receives the fallback message and context.needsHuman becomes true

Scenario: Session in HANDOFF
  Given a session in status "HANDOFF"
  When the customer writes a new message
  Then the message is saved and the LLM is not invoked
```

---

### HU-20 — Browse Menu via WhatsApp

| Field         | Value              |
| ------------- | ------------------ |
| Epic / Type   | EP-09 · User Story |
| Actor         | Customer           |
| Priority / SP | Must · 3           |
| Scope         | BE                 |
| **Requires**  | HT-15              |
| **Enables**   | HU-21              |

**Story:** As a customer, I want to ask the bot what products are available and their prices, so I can decide what to order.

**Requirements (IEEE 830)**

- **RF-HU20-1** Greet new conversations introducing Naticake and offering the menu or ordering.
- **RF-HU20-2** Tool `get_menu` reuses the `catalog` active menu service and formats COP prices (`$65.000`).
- **RF-HU20-3** Split outbound responses exceeding 1,500 characters into multiple messages.
- **RF-HU20-4** Never confirm or offer inactive or nonexistent products (RN-01).
- **RF-HU20-5** Reject customization requests politely, explaining the menu is closed and suggesting catalog options.
- **RF-HU20-6** Redirect off-topic queries back to menu and orders.

**Acceptance Criteria**

```gherkin
Scenario: Customer requests menu
  Given active and inactive products in catalog
  When a customer writes "Hola, ¿qué tortas tienen?"
  Then the bot lists only active products with formatted COP prices

Scenario: Customization request
  Given a customer asking for "torta de zanahoria sin nueces"
  When the bot replies
  Then it explains the menu is closed and suggests available catalog items
```

---

### HU-21 — Build Cart & Quote via WhatsApp

| Field         | Value              |
| ------------- | ------------------ |
| Epic / Type   | EP-09 · User Story |
| Actor         | Customer           |
| Priority / SP | Must · 5           |
| Scope         | BE                 |
| **Requires**  | HU-20              |
| **Enables**   | HU-22              |

**Story:** As a customer, I want to add or remove items and see the total before confirming, so I know exactly how much I will pay.

**Requirements (IEEE 830)**

- **RF-HU21-1** Tool `update_cart` supports `action` (`add`, `remove`, `set`), `productId`, and `quantity`, persisted in `ChatSession.context.cart`.
- **RF-HU21-2** Validate integer quantity 1–50 and active products; return validation errors to the LLM on failure.
- **RF-HU21-3** Compute subtotals strictly on the server in integer cents using current catalog prices.
- **RF-HU21-4** Return a pre-formatted `formattedSummary` string that the bot reproduces verbatim without recalculating.
- **RF-HU21-5** Persist the cart throughout the active session.

**Acceptance Criteria**

```gherkin
Scenario: Add items and quote
  Given active products in catalog
  When the customer requests 2 carrot cakes and 1 brownie
  Then update_cart persists the cart and returns the server-computed subtotal

Scenario: Price updated mid-session
  Given a cart item whose catalog price changes from 65000 to 70000
  When the customer requests an updated quote
  Then the subtotal reflects the current price of 70000
```

---

### HU-22 — Set Delivery Method, Address & Schedule

| Field         | Value              |
| ------------- | ------------------ |
| Epic / Type   | EP-09 · User Story |
| Actor         | Customer           |
| Priority / SP | Must · 5           |
| Scope         | BE                 |
| **Requires**  | HU-21              |
| **Enables**   | HU-23              |

**Story:** As a customer, I want to specify pickup or delivery, my address, and desired date/time, so my order arrives when and where I need it.

**Requirements (IEEE 830)**

- **RF-HU22-1** Tool `set_delivery` stores `method` (`PICKUP | DELIVERY`), `address?`, `notes?`, and `scheduledFor` in `ChatSession.context`.
- **RF-HU22-2** Ask for delivery method if omitted; do not allow order confirmation without it (RN-03).
- **RF-HU22-3** Require `address` >= 10 chars when `method = DELIVERY`.
- **RF-HU22-4** Interpret natural-language dates in `America/Bogota`; require `scheduledFor >= now + max(prepTimeMinutes)`, `<= 30 days`, and inside `BUSINESS_HOURS`.
- **RF-HU22-5** Repeat the parsed date in readable Spanish and ask confirmation if ambiguous.
- **RF-HU22-6** Apply `DELIVERY_FEE_DEFAULT` for `DELIVERY` and `0` for `PICKUP`.

**Acceptance Criteria**

```gherkin
Scenario: Delivery with valid address and time
  Given a non-empty cart
  When the customer specifies delivery to "Calle 5 # 38-20" for tomorrow at 3 pm
  Then set_delivery stores DELIVERY, the address, and the ISO timestamp
  And the bot confirms the parsed date in Spanish

Scenario: Insufficient prep time
  Given a cart requiring 40 minutes preparation
  When the customer requests delivery in 15 minutes
  Then the bot explains more time is needed and proposes the earliest valid slot
```

**Additional DoR:** `DELIVERY_FEE_DEFAULT` and `BUSINESS_HOURS` defined.

---

### HU-23 — Confirm Order & Deliver Payment Instructions

| Field         | Value              |
| ------------- | ------------------ |
| Epic / Type   | EP-09 · User Story |
| Actor         | Customer           |
| Priority / SP | Must · 5           |
| Scope         | BE                 |
| **Requires**  | HU-22              |
| **Enables**   | HU-24, HU-25       |

**Story:** As a customer, I want to confirm my order and receive payment instructions, so my order is registered and ready for payment.

**Requirements (IEEE 830)**

- **RF-HU23-1** Tool `create_order` runs only with a non-empty cart, defined delivery logistics, and explicit customer confirmation of the summary.
- **RF-HU23-2** Reuses `orders/creation` with `source = WHATSAPP`, `createdById = null`, and `chatSessionId`.
- **RF-HU23-3** Replies with order number, summary, delivery details, total, and `PAYMENT_INSTRUCTIONS`.
- **RF-HU23-4** Clears `context.cart` and stores `context.pendingOrderId`.
- **RF-HU23-5** Prevents duplicate orders if the customer sends confirmation twice.
- **RF-HU23-6** If a product became inactive before confirmation, aborts creation, notifies which product is unavailable, and updates the cart.

**Acceptance Criteria**

```gherkin
Scenario: Explicit confirmation creates order
  Given a complete cart and delivery info
  When the customer replies "sí, confirmo"
  Then an order is created with source "WHATSAPP"
  And the customer receives orderNumber, total, and PAYMENT_INSTRUCTIONS

Scenario: Duplicate confirmation
  Given an order just created from the cart
  When the customer sends "sí, confirmo" again
  Then no second order is created and the bot references the existing order
```

**Additional DoR:** `PAYMENT_INSTRUCTIONS` defined.

---

### HU-24 — Receive & Verify WhatsApp Payment Proof

| Field         | Value                                    |
| ------------- | ---------------------------------------- |
| Epic / Type   | EP-09 · User Story                       |
| Actor         | Customer, Cashier (`payments:confirm`)   |
| Priority / SP | Must · 5                                 |
| Scope         | BE + FE                                  |
| **Requires**  | HU-23, HT-14                             |
| **Enables**   | Counter payment proof verification queue |

**Story:** As a customer, I want to send my payment receipt in the same chat, and as a cashier, I want to verify or reject it, so WhatsApp payments are confirmed accurately.

**Requirements (IEEE 830)**

- **RF-HU24-1** Detect customer images/PDFs (<= 5 MB), download via `downloadMedia`, and store in a private Supabase Storage bucket (delivered to staff via 5 min signed URLs).
- **RF-HU24-2** Match against the customer's unpaid (`UNPAID`/`PARTIALLY_PAID`) order; ask for `orderNumber` if multiple exist; inform if none exist.
- **RF-HU24-3** Tool `register_payment_proof` creates a `Payment` in `PENDING` status for the remaining balance. Reject duplicate pending proofs while one is under review; allow retry after `REJECTED`.
- **RF-HU24-4** Bot replies "Recibimos tu comprobante. Lo estamos verificando" and never claims payment is approved.
- **RF-HU24-5** Expose `GET /payments?status=PENDING`, `POST /payments/:id/confirm`, and `POST /payments/:id/reject` (mandatory `reason` 5–200 chars, sets `Payment.rejectionReason`) for staff (`payments:confirm`).
- **RF-HU24-6** Confirming a pending payment updates `Order.paymentStatus` atomically in integer cents and notifies the customer on WhatsApp if within the 24 h window (and notifies rejection reason on reject).

**Acceptance Criteria**

```gherkin
Scenario: Customer uploads valid receipt
  Given a customer with an unpaid WhatsApp order
  When they send a 1 MB PNG receipt for Nequi
  Then a PENDING payment is created with proof stored in Supabase
  And the bot replies that staff is verifying it

Scenario: Cashier rejects unreadable proof
  Given a PENDING payment proof
  When a Cashier rejects it with reason "Comprobante ilegible"
  Then the payment becomes REJECTED with rejectionReason saved
  And the customer receives the reason via WhatsApp (if inside 24 h window)
```

---

### HU-25 — Check Order Status via WhatsApp

| Field         | Value              |
| ------------- | ------------------ |
| Epic / Type   | EP-09 · User Story |
| Actor         | Customer           |
| Priority / SP | Should · 3         |
| Scope         | BE                 |
| **Requires**  | HU-23              |
| **Enables**   | —                  |

**Story:** As a customer, I want to ask the bot about my order status without calling the bakery.

**Requirements (IEEE 830)**

- **RF-HU25-1** Tool `get_order_status` accepts optional `orderNumber`; when omitted, queries the customer's most recent non-terminal order.
- **RF-HU25-2** Scopes queries strictly to the sender's normalized phone (never exposes another customer's order).
- **RF-HU25-3** Translates status to friendly Spanish (`PENDING`, `IN_PREPARATION`, `READY`, `DELIVERED`, `CANCELLED`) plus `paymentStatus`, scheduled time, and delivery method.

**Acceptance Criteria**

```gherkin
Scenario: Active order inquiry
  Given a customer with an order in "IN_PREPARATION"
  When they ask "¿cómo va mi pedido?"
  Then the bot replies that it is being baked along with scheduledFor

Scenario: Another customer's order number
  Given order #105 belongs to a different phone
  When a customer asks for order #105
  Then the bot responds that it cannot find that order
```

---

### HU-26 — Notify Customer When Order Is Ready

| Field         | Value               |
| ------------- | ------------------- |
| Epic / Type   | EP-09 · User Story  |
| Actor         | System -> Customer  |
| Priority / SP | Must · 5            |
| Scope         | BE                  |
| **Requires**  | HU-19, HT-13, HT-14 |
| **Enables**   | —                   |

**Story:** As a customer, I want a WhatsApp message as soon as my order is ready, so I can pick it up or expect delivery.

**Requirements (IEEE 830)**

- **RF-HU26-1** Worker `bot.notify-ready` sends notification to `order.customerPhone`.
- **RF-HU26-2** Sends free text if the customer messaged within 24 h; otherwise sends Meta-approved template `pedido_listo` (name, orderNumber, deliveryMethod).
- **RF-HU26-3** Records `readyNotifiedAt` and a `ChatMessage` (`role = SYSTEM`) on success.
- **RF-HU26-4** Retries per HT-13; on final failure logs error and leaves `readyNotifiedAt` null (POS shows "No notificado" badge after 5 min).
- **RF-HU26-5** Idempotent: never sends twice if `readyNotifiedAt` is already set.

**Acceptance Criteria**

```gherkin
Scenario: Inside 24 h window
  Given a customer who messaged 3 hours ago and an order marked READY
  When bot.notify-ready runs
  Then a free-text WhatsApp message is sent and readyNotifiedAt is recorded

Scenario: Outside 24 h window
  Given a customer who last messaged 2 days ago
  When bot.notify-ready runs
  Then the Meta template "pedido_listo" is sent with variables
```

**Additional DoR:** Template `pedido_listo` created and **approved by Meta**.

---

### HU-27 — Human Handoff Inbox

| Field         | Value                                             |
| ------------- | ------------------------------------------------- |
| Epic / Type   | EP-09 · User Story                                |
| Actor         | Customer, Cashier (`chats:view`, `chats:handoff`) |
| Priority / SP | Must · 8                                          |
| Scope         | BE + FE                                           |
| **Requires**  | HT-15                                             |
| **Enables**   | —                                                 |

**Story:** As a customer, I want to speak to a human when the bot cannot help, and as a cashier, I want to take over and reply from the web app.

**Requirements (IEEE 830)**

- **RF-HU27-1** Transition session to `HANDOFF` when customer invokes `request_human`, `context.needsHuman = true`, or a cashier claims it.
- **RF-HU27-2** Reply "Un asesor te contactará pronto" upon entering `HANDOFF`.
- **RF-HU27-3** Expose `GET /chats?status=HANDOFF` (`chats:view`) sorted oldest-first, and `GET /chats/:id/messages` (paginated).
- **RF-HU27-4** Expose `POST /chats/:id/handoff` and `POST /chats/:id/release` (`chats:handoff`).
- **RF-HU27-5** Expose `POST /chats/:id/messages` sending WhatsApp text inside the 24 h window and storing `ChatMessage` (`role = ASSISTANT`, `sentById = user.id`); reject outside the window with `422 WINDOW_CLOSED`.
- **RF-HU27-6** Frontend inbox displays waiting count and polls every 15 s.

**Acceptance Criteria**

```gherkin
Scenario: Customer requests human agent
  Given an active bot conversation
  When the customer writes "quiero hablar con un asesor"
  Then status becomes "HANDOFF", the bot silences, and the chat appears in the inbox

Scenario: Cashier replies outside 24 h window
  Given a HANDOFF chat whose last customer message was 30 hours ago
  When a Cashier tries to send a free-text message
  Then the response is 422 with code "WINDOW_CLOSED"

Scenario: Release back to bot
  Given a chat in HANDOFF
  When a Cashier calls POST /chats/:id/release
  Then status returns to ACTIVE and the bot resumes answering
```

**Loading States:** **EC-01**, **EC-02** "No hay conversaciones esperando", **EC-04**, **EC-03**, **EC-07**.

---

# EPIC EP-10 — Reports & Operations

**Common Rule:** All reports enforce `DataScope` (`isTest`), group dates in `America/Bogota`, and reject `from > to` or ranges > 366 days with `422`.

---

### HU-28 — Sales Report

| Field         | Value                  |
| ------------- | ---------------------- |
| Epic / Type   | EP-10 · User Story     |
| Actor         | Admin (`reports:view`) |
| Priority / SP | Should · 5             |
| Scope         | BE + FE                |
| **Requires**  | Baseline               |
| **Enables**   | —                      |

**Story:** As the owner, I want to see revenue, order counts, and top products by period, so I can plan production and purchasing.

**Requirements (IEEE 830)**

- **RF-HU28-1** Expose `GET /reports/sales?from&to&groupBy=day|week|month`.
- **RF-HU28-2** Include non-`CANCELLED` orders settled/created in the range (excluding `CANCELLED`).
- **RF-HU28-3** Return total revenue, order count, average ticket, time series by `groupBy`, top 5 products (quantity and revenue), breakdown by confirmed payment method, and breakdown by delivery method.
- **RF-HU28-4** Return zeros (not error) for empty ranges; p95 <= 2 s for 366-day ranges.

**Acceptance Criteria**

```gherkin
Scenario: Sales range excludes cancelled and test orders
  Given 10 live orders, 1 cancelled order, and 2 isTest orders in October
  When Admin queries October sales grouped by day
  Then totals include only the 10 live non-cancelled orders

Scenario: Range exceeding 366 days
  Given a 400-day date range
  When queried
  Then the response is 422
```

**Loading States:** **EC-01** KPI & chart skeletons; **EC-02** "No hay ventas en este periodo"; **EC-03**; **EC-04** dimmed refresh; **EC-05**.

---

### HU-29 — Customer Retention Metrics

| Field         | Value                  |
| ------------- | ---------------------- |
| Epic / Type   | EP-10 · User Story     |
| Actor         | Admin (`reports:view`) |
| Priority / SP | Should · 3             |
| Scope         | BE + FE                |
| **Requires**  | Baseline               |
| **Enables**   | —                      |

**Story:** As the owner, I want to measure new vs. returning customers and repeat frequency, so I know whether customers come back.

**Requirements (IEEE 830)**

- **RF-HU29-1** Expose `GET /reports/retention?from&to`.
- **RF-HU29-2** **New customers:** `firstOrderAt` within range; **Returning customers:** `firstOrderAt < from` with >= 1 non-cancelled order in range.
- **RF-HU29-3** **Repeat rate:** customers with `totalOrders >= 2` / customers with `totalOrders >= 1`.
- **RF-HU29-4** **Average reorder interval (days):** average days between consecutive orders for customers with >= 2 orders (`null` / "Sin datos" if none).
- **RF-HU29-5** Top 10 customers in range; mask phones unless caller also has `customers:view`.

**Acceptance Criteria**

```gherkin
Scenario: Masked phones without customers:view
  Given a user with "reports:view" but not "customers:view"
  When they query GET /reports/retention
  Then top customer phone numbers are masked
```

---

### HU-30 — Preparation Times Report

| Field         | Value                  |
| ------------- | ---------------------- |
| Epic / Type   | EP-10 · User Story     |
| Actor         | Admin (`reports:view`) |
| Priority / SP | Should · 3             |
| Scope         | BE + FE                |
| **Requires**  | HU-18, HU-19           |
| **Enables**   | —                      |

**Story:** As the owner, I want to measure queue wait time, baking duration, and on-time completion rate, so I can spot kitchen bottlenecks.

**Requirements (IEEE 830)**

- **RF-HU30-1** Expose `GET /reports/preparation-times?from&to` over non-`CANCELLED` orders with `readyAt` in range.
- **RF-HU30-2** Return mean, median, and p90 (in minutes) of queue time (`preparationStartedAt - createdAt`) and baking time (`readyAt - preparationStartedAt`).
- **RF-HU30-3** Return on-time percentage (`readyAt <= scheduledFor`).

**Acceptance Criteria**

```gherkin
Scenario: Baking time and on-time percentage
  Given 10 completed orders where 9 finished before scheduledFor
  When queried
  Then on-time compliance is 90% and baking metrics reflect readyAt minus preparationStartedAt
```

---

### HT-16 — Scheduled Test Data Purge

| Field         | Value             |
| ------------- | ----------------- |
| Epic / Type   | EP-10 · Technical |
| Actor         | System            |
| Priority / SP | Should · 3        |
| Scope         | BE                |
| **Requires**  | HT-13             |
| **Enables**   | —                 |

**Story:** As the team, I want old `isTest` records cleaned up automatically, so production does not accumulate test clutter.

**Requirements (IEEE 830)**

- **RF-HT16-1** Run `maintenance.purge-test-data` daily at 03:00 (`America/Bogota`).
- **RF-HT16-2** Delete `isTest = true` orders older than `TEST_DATA_RETENTION_DAYS` (default 30) along with items, payments, history, audit logs, and linked Storage proofs.
- **RF-HT16-3** Delete `isTest = true` chat sessions/messages inactive beyond retention, then orphaned `isTest = true` customers with no orders or sessions.
- **RF-HT16-4** Never modify or delete any `isTest = false` record (verified by integration test).
- **RF-HT16-5** Log counts deleted per entity type.

**Acceptance Criteria**

```gherkin
Scenario: Real data untouched
  Given 90-day-old live orders and 90-day-old isTest orders
  When maintenance.purge-test-data executes
  Then all live orders remain intact and expired isTest orders are removed
```

---

### HT-17 — Observability & Basic Alerts

| Field         | Value             |
| ------------- | ----------------- |
| Epic / Type   | EP-10 · Technical |
| Actor         | Engineering team  |
| Priority / SP | Should · 3        |
| Scope         | BE / Infra        |
| **Requires**  | HT-13             |
| **Enables**   | —                 |

**Story:** As the team, I want automated alerts for service outages, failed jobs, and webhook abuse before customers notice.

**Requirements (IEEE 830)**

- **RF-HT17-1** Report unhandled errors to an error-tracking service with PII scrubbed.
- **RF-HT17-2** External uptime monitor polling `GET /health` every minute, alerting after 2 consecutive failures.
- **RF-HT17-3** Alert when the `pg-boss` dead-letter queue has >= 1 job.
- **RF-HT17-4** Alert when `/webhooks/whatsapp` rejects > 20 invalid signatures within 5 minutes.
- **RF-HT17-5** Alerts deliver to the team channel including environment and `requestId` or `jobId`.

---

# ANNEX A — Remaining Dependency Matrix & Critical Path

| ID    | Title                             | Epic  | Priority | SP  | Requires            | Enables                                  |
| ----- | --------------------------------- | ----- | -------- | --- | ------------------- | ---------------------------------------- |
| HT-12 | Realtime Event Hub (SSE)          | EP-08 | Must     | 5   | Baseline            | HU-17, HU-18, HU-19                      |
| HU-17 | Live Kitchen Queue                | EP-08 | Must     | 5   | HT-12               | HU-18                                    |
| HU-18 | Start Order Preparation           | EP-08 | Must     | 2   | HU-17               | HU-19, HU-30                             |
| HU-19 | Mark Order Ready                  | EP-08 | Must     | 3   | HU-18, HT-13        | HU-26, HU-30                             |
| HT-13 | Background Jobs (`pg-boss`)       | EP-09 | Must     | 5   | Baseline            | HU-19, HT-14, HT-15, HU-26, HT-16, HT-17 |
| HT-14 | WhatsApp Webhook & Client         | EP-09 | Must     | 5   | HT-13               | HT-15, HU-24, HU-26                      |
| HT-15 | LLM Orchestrator                  | EP-09 | Must     | 8   | HT-13, HT-14        | HU-20 to HU-25, HU-27                    |
| HU-20 | Browse Menu via WhatsApp          | EP-09 | Must     | 3   | HT-15               | HU-21                                    |
| HU-21 | Cart & Quote via WhatsApp         | EP-09 | Must     | 5   | HU-20               | HU-22                                    |
| HU-22 | Delivery Method & Schedule        | EP-09 | Must     | 5   | HU-21               | HU-23                                    |
| HU-23 | Order Confirmation & Payment Info | EP-09 | Must     | 5   | HU-22               | HU-24, HU-25                             |
| HU-24 | WhatsApp Payment Proof & Review   | EP-09 | Must     | 5   | HU-23, HT-14        | —                                        |
| HU-25 | Order Status via WhatsApp         | EP-09 | Should   | 3   | HU-23               | —                                        |
| HU-26 | "Order Ready" Notification        | EP-09 | Must     | 5   | HU-19, HT-13, HT-14 | —                                        |
| HU-27 | Human Handoff Inbox               | EP-09 | Must     | 8   | HT-15               | —                                        |
| HU-28 | Sales Report                      | EP-10 | Should   | 5   | Baseline            | —                                        |
| HU-29 | Customer Retention Metrics        | EP-10 | Should   | 3   | Baseline            | —                                        |
| HU-30 | Preparation Times Report          | EP-10 | Should   | 3   | HU-18, HU-19        | —                                        |
| HT-16 | Scheduled Test Data Purge         | EP-10 | Should   | 3   | HT-13               | —                                        |
| HT-17 | Observability & Basic Alerts      | EP-10 | Should   | 3   | HT-13               | —                                        |

**Critical Path (post-baseline):** `HT-13 -> HT-14 -> HT-15 -> HU-20 -> HU-21 -> HU-22 -> HU-23 -> HU-24` (and `HT-12 -> HU-17 -> HU-18 -> HU-19 -> HU-26` for live kitchen-to-customer notifications).

---

# ANNEX B — Out of Scope & Open Business Decisions

## Out of Scope for v1.x

| Idea                                             | Notes                                                               |
| ------------------------------------------------ | ------------------------------------------------------------------- |
| Role & permission management UI                  | Product Phase 2; schema already supports `roles:manage`             |
| Automated payment gateway (e.g. Wompi)           | Plugs into payment confirmation via webhook without schema redesign |
| Automatic unpaid order expiration                | Requires business expiration policy (e.g. 24 h)                     |
| WhatsApp cancellation & payment-reminder notices | Require Meta-approved templates                                     |
| Saved customer addresses                         | Currently stored per order                                          |
| CSV export for reports                           | Extension to HU-28..30                                              |
| Per-slot kitchen baking capacity limits          | Future production scheduling feature                                |
| Thermal receipt / ticket printing                | Complement to KDS                                                   |
| Marketing re-engagement campaigns                | Require opt-in consent and Meta marketing templates                 |

## Open Business Decisions

| Decision                                                | Impacts             |
| ------------------------------------------------------- | ------------------- |
| Default delivery fee (`DELIVERY_FEE_DEFAULT`)           | HU-22               |
| Business hours (`BUSINESS_HOURS`)                       | HU-22               |
| Payment instructions (`PAYMENT_INSTRUCTIONS`)           | HU-23               |
| `pedido_listo` template copy & Meta approval            | HU-26               |
| LLM provider & model (OpenAI vs. Gemini)                | HT-15               |
| VAT handling (included vs. itemized)                    | HU-28               |
| Refund operational policy                               | Order cancellations |
| Test data & chat retention (`TEST_DATA_RETENTION_DAYS`) | HT-16               |
