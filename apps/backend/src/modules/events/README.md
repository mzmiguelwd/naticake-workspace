# Events Module

Manages commercial events (pop-ups, fairs, special dates), their active/closed lifecycle, and real-time financial summaries derived from associated orders.

## Endpoints

All routes require authentication.

- `GET /api/events`: Lists events with optional `status` (`ACTIVE` | `CLOSED`) or `onlyActive=true` filter, ordered by `status ASC, startsAt DESC`. Requires `events:view`.
- `GET /api/events/:id`: Returns a single event with order count and financial summary (`totalSales`, `totalPaid`, `pendingBalance`). Requires `events:view`.
- `POST /api/events`: Creates an event validating `endsAt > startsAt`. Requires `events:manage`.
- `PATCH /api/events/:id`: Partially updates event details and re-validates the resulting date range. Requires `events:manage`.
- `PATCH /api/events/:id/status`: Toggles event status between `ACTIVE` and `CLOSED`. Requires `events:manage`.
- `DELETE /api/events/:id`: Deletes an event only if it has no associated orders. Requires `events:manage`.

## Invariants

- Financial summaries (`totalSales`, `totalPaid`, `pendingBalance`) and `_count.orders` are strictly scoped to the caller's `DataScope` (`isTest`), excluding `CANCELLED` orders and summing only `CONFIRMED` payments in integer cents.
- Events with any associated orders cannot be deleted (`EVENT_HAS_ORDERS`); they must be closed (`CLOSED`) instead.
- `endsAt` must always be strictly greater than `startsAt`, both on creation and on partial updates.
