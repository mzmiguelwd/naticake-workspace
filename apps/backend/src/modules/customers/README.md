# Customers Module

Manages customer identity resolution by phone number, scoped search, and customer order history.

## Endpoints

All routes require authentication and the `customers:view` permission.

- `GET /api/customers`: Paginated search by phone prefix (digits) or case-insensitive name fragment, strictly scoped to the caller's `isTest` mode.
- `GET /api/customers/:phone`: Returns customer profile and up to 20 recent orders. Order `total` is included only when the caller has `orders:view_financials` (or `ADMIN`).
- `PATCH /api/customers/:phone`: Edits the name and/or the phone. Requires `customers:manage` too. Both phones are locked in a stable order, a new phone must be free in both modes, and each change is written to `CustomerAuditLog` (`PHONE_CHANGED` or `PROFILE_UPDATED`) with an optional reason.

## Architecture

- `customers.identity.repository.ts`: The phone identity lock (`withPhoneIdentity`, `withPhoneIdentityInTransaction`, `lockCustomerPhones`). Every write that creates a customer or changes a phone goes through it.
- `customers.repository.ts`: Search, detail with order stats, and profile edits.
- `customers.service.ts`: Scope checks and the public API below.

## Public API (`index.ts`)

- `findOrCreateCustomer(phone, name?)`: Resolves or registers a customer in its own transaction with retry handling. Used by bots, jobs, and standalone callers.
- `findOrCreateCustomerInTransaction(tx, phone, name, scope)`: Same resolution logic inside a caller-managed transaction (e.g., order creation).
- `setCustomerNameFromChat({ phone, isTest, name })`: The name a customer gave the WhatsApp bot on their first order. Written like a staff edit (`PROFILE_UPDATED`, with the reason "Nombre indicado por el cliente en WhatsApp") but with no author.
- `withPhoneIdentity(phone, operation)`: The lock itself, for modules that resolve customers in their own transaction (the WhatsApp bot).

## Invariants

- Phone identity resolution runs under a PostgreSQL advisory lock (`lockPhoneIdentityRaw`) shared with `test-phones`, preventing duplicate customers or cross-mode collisions under concurrency.
- A customer's `name` is only filled when currently `null`; existing names are never overwritten automatically. The one exception is the name the customer types to the bot themselves (`setCustomerNameFromChat`), which is recorded in the audit log.
- Cross-mode access is strictly blocked: searches and detail lookups treat customers from the other mode (`isTest`) as non-existent, and `findOrCreateCustomer` throws `CUSTOMER_SCOPE_MISMATCH` (`409`).
