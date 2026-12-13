# Orders Module

Core transactional module managing the full order lifecycle: creation (POS and external channels), partial editing with audit logs, operational state transitions, split/partial payments, and permission-scoped queries.

## Endpoints

All routes require authentication.

- `GET /api/orders`: Paginated order list with filters (`status`, `paymentStatus`, `eventId`, `deliveryMethod`, `scheduledFrom`/`scheduledTo`, `search`). Requires `orders:view`.
- `POST /api/orders`: Creates an order (optionally with `initialPayments` and `initialStatus`). Requires `orders:create`.
- `GET /api/orders/cancellation-context`: Checks whether an order requires refund confirmation before cancelling. Requires `orders:cancel`.
- `GET /api/orders/:id`: Full order detail, status history, audit logs, and payments. Requires `orders:view`.
- `PATCH /api/orders/:id`: Edits logistics, customer, and/or items on non-terminal orders and records an `OrderAuditLog`. Requires `orders:edit`.
- `POST /api/orders/:id/cancel`: Cancels an order with a mandatory reason (5–200 chars) and refund confirmation when confirmed payments exist. Requires `orders:cancel`.
- `POST /api/orders/:id/transition`: Executes an operational status transition; each transition checks its own permission inside `order-state-machine.ts`.
- `POST /api/orders/:id/payments`: Records one or more confirmed payments against an order's remaining balance. Requires `payments:confirm`.

## Architecture

The module is split by subdomain. Each folder has the same layers: `*.service.ts` (use case),
`*.repository.ts` (the only Prisma access), `*.types.ts` and `__tests__/`. HTTP stays at the root.

```
orders/
├── orders.routes.ts / orders.controller.ts / orders.module.ts   HTTP and wiring
├── orders.schemas.ts      Shared request schemas (id param, list query, transition, cancel)
├── orders.constants.ts / orders.errors.ts / orders.events.ts
├── index.ts               Public API for other modules
├── creation/              New orders (POS and WhatsApp)
├── editing/               Partial edits of an existing order
├── transitions/           Status changes and the "order ready" notice claim
├── payments/              Confirmed payments against the balance, and transfer proofs
└── queries/               Read-only list and detail
```

- `transitions/order-state-machine.ts`: Pure transition table (`PENDING` -> `IN_PREPARATION` -> `READY` -> `DELIVERED`, kitchen rollbacks and `CANCELLED`) with per-transition permission and reason validation.
- `transitions/order-transitions.repository.ts`: The single writer of `Order.status`, in `Serializable` transactions. It also claims and releases `readyNotifiedAt`, so one notice is sent per order.
- `transitions/order-transitions.service.ts`: `transitionOrder` (the only entry point to change status), the cancellation context, and the ready notice claim used by the bot.
- `creation/`: Validates product availability (a WhatsApp order may not include a product sold only at the store), schedule windows and quantity caps, and prevents initial overpayments before persisting, retrying on concurrency conflicts.
- `editing/`:
  - `order-editing.rules.ts`: Pure rules with no I/O (logistics, pricing, discount, partial refund plan, audit diff), covered by unit tests.
  - `order-editing.repository.ts`: A unit of work (`withEditTransaction`) that runs every write of one edit in a single `Serializable` transaction. It never writes `Order.status`.
  - `order-editing.service.ts`: Orchestrates the rules and the unit of work.
- `payments/`: Records confirmed payments atomically in integer cents under `Serializable` isolation, and updates `paymentStatus`/`paidAt`. Also the writes of transfer payments (used by the `transfer-payments` module): a `PENDING` proof for the balance (only WhatsApp's media id), the confirmation of an order's transfer (its latest proof, or a new confirmed transfer, with the amount seen in the bank), the rejection of a proof (with a reason and a new window) and the order's `paymentDueAt` / reminder claim. A `PENDING` proof never counts toward the balance.
- `queries/`: Read-only list and detail that enforce `DataScope` (`isTest`) and strip financial fields (`subtotal`, `total`, `deliveryFee`, `payments`, `PAYMENT_VOIDED` logs) when the caller lacks `orders:view_financials`.
- `orders.events.ts`: In-process `EventEmitter` publishing `order.status_changed` and `order.removed` strictly after the commit.

### Public API (`index.ts`)

Other modules import only from `index.ts`: `orderEvents`, `orderCreationService`, `transitionOrder`, `claimReadyNotice`/`releaseReadyNotice`, `recordOrderPayments` and their types.

## Invariants

- All reads and writes are isolated by `DataScope` (`isTest`). Orders from the opposite mode are reported as `404 ORDER_NOT_FOUND`.
- Monetary calculations run in integer cents (`shared/money`) to avoid floating-point drift.
- Order rows are written only by the transitions, editing and payments repositories; only the transitions repository writes `Order.status`. An ESLint rule enforces it.
- Without `orders:view_financials`, callers only see active operational statuses (`PENDING`, `IN_PREPARATION`, `READY`) and no monetary amounts.
