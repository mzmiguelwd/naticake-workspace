# Customers Module

Manages customer identity resolution by phone number, scoped search, and customer order history.

## Endpoints

All routes require authentication and the `customers:view` permission.

- `GET /api/customers`: Paginated search by phone prefix (digits) or case-insensitive name fragment, strictly scoped to the caller's `isTest` mode.
- `GET /api/customers/:phone`: Returns customer profile and up to 20 recent orders. Order `total` is included only when the caller has `orders:view_financials` (or `ADMIN`).

## Public Service API

- `findOrCreateCustomer(phone, name?)`: Resolves or registers a customer in its own transaction with retry handling. Used by bots, jobs, and standalone callers.
- `findOrCreateCustomerInTransaction(tx, phone, name, scope)`: Same resolution logic inside a caller-managed transaction (e.g., order creation).

## Invariants

- Phone identity resolution runs under a PostgreSQL advisory lock (`lockPhoneIdentityRaw`) shared with `test-phones`, preventing duplicate customers or cross-mode collisions under concurrency.
- A customer's `name` is only filled when currently `null`; existing names are never overwritten automatically.
- Cross-mode access is strictly blocked: searches and detail lookups treat customers from the other mode (`isTest`) as non-existent, and `findOrCreateCustomer` throws `CUSTOMER_SCOPE_MISMATCH` (`409`).
