# KDS Module

Provides the real-time Kitchen Display System (KDS) queue and Server-Sent Events (SSE) stream so kitchen screens reflect order creations, status transitions, and cancellations without manual reloads.

## Endpoints

- `GET /api/kds/queue`: Returns active kitchen orders (`PENDING`, `IN_PREPARATION` and `READY`, which stays until it is delivered) ordered by `scheduledFor ASC, createdAt ASC`, including items (product name and quantity), `source`, `readyNotifiedAt`, `deliveryMethod`, `scheduledFor`, `preparationStartedAt`, and `maxPrepTimeMinutes`. Requires authentication and `orders:view`.
- `POST /api/kds/stream-ticket`: Issues a single-use, 30-second stream ticket bound to the caller's `DataScope` (`isTest`) and permissions. Requires authentication and `orders:view`.
- `GET /api/kds/stream?ticket=...`: Opens an SSE stream after validating and consuming the single-use ticket (returns `401 KDS_INVALID_TICKET` if missing, expired, or reused). Sends a `: heartbeat` comment every 25 seconds with `Cache-Control: no-cache, no-transform` and `X-Accel-Buffering: no`.

## SSE Events

Subscribed to post-commit domain events from `orders.events.ts`:

- `order.status_changed`: Emitted when an active order is created (`PENDING`, `IN_PREPARATION` or `READY`) or transitions state. Payload contains the sanitized `KdsQueueItem`.
- `order.removed`: Emitted when an order is `CANCELLED`. Payload contains `{ id, orderNumber, status }`.

## Invariants

- Responses and SSE payloads never include monetary amounts (`subtotal`, `total`, `payments`) or customer phone numbers.
- Queue queries and SSE broadcasts are strictly isolated by `DataScope` (`isTest`); live and `DEV` sandbox events never mix.
- Stream tickets are single-use and expire after 30 seconds; concurrent SSE connections are capped at 50 (`503 KDS_MAX_CONNECTIONS`).
- All open SSE streams are closed cleanly during `SIGTERM`/`SIGINT` via `kdsStreamHub.closeAll()` so HTTP server shutdown does not stall.
