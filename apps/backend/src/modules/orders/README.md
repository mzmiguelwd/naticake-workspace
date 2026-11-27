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

- `order-state-machine.ts`: Pure transition table (`PENDING` -> `IN_PREPARATION` -> `READY` -> `DELIVERED`, kitchen rollbacks, and `CANCELLED`) with per-transition permission and reason validation.
- `orders.repository.ts`: Single writer for `Order.status` and order edits, both wrapped in `Serializable` transactions.
- `creation/`: Validates product availability, schedule windows, item quantity caps, and prevents initial overpayments before persisting with retry on concurrency conflicts.
- `editing/`: Validates partial updates without touching `Order.status`, recalculates `paymentStatus`, and prevents totals below already-paid amounts.
- `payments/`: Records confirmed payments atomically in integer cents under `Serializable` isolation.
- `queries/`: Read-only list and detail queries that enforce `DataScope` (`isTest`) and strip financial fields (`subtotal`, `total`, `deliveryFee`, `payments`, `PAYMENT_VOIDED` logs) when the caller lacks `orders:view_financials`.
- `orders.events.ts`: In-process `EventEmitter` publishing `order.status_changed` and `order.removed` strictly after DB commit.

## Invariants

- All reads and writes are isolated by `DataScope` (`isTest`). Orders from the opposite mode are reported as `404 ORDER_NOT_FOUND`.
- Monetary calculations run in integer cents to avoid floating-point drift.
- Without `orders:view_financials`, callers only see active operational statuses (`PENDING`, `IN_PREPARATION`, `READY`) and no monetary amounts.
