# Health Module

Exposes `GET /health` to verify service availability and PostgreSQL connectivity.

## Contract

- **200 OK**: `{ "status": "ok", "version": "<build-version>" }`
- **503 Service Unavailable**: `{ "status": "degraded", "version": "<build-version>" }`
- Always responds with `Cache-Control: no-store`.

## Architecture

- `health.routes.ts` / `health.controller.ts`: HTTP mapping and response formatting.
- `health.service.ts`: Enforces `DB_TIMEOUT_MS` (3s) over the injected `DatabaseCheck`.
- `health.repository.ts`: Executes `pingDatabaseRaw` via the shared Prisma client.

## Invariants

- Deliberately bypasses the standard `{ error: ... }` envelope because deployment probes expect `{ status, version }`.
- Excluded from the global rate limiter.
- Healthy requests are logged at `debug` level by `requestLogging` to avoid log noise.
