# Test Phones Module

Manages the whitelist of phone numbers treated as test identities (`isTest = true`) for unauthenticated external channels (such as WhatsApp API webhooks or public checkouts).

## Endpoints

All routes require authentication and the `dev:access` permission.

- `GET /api/test-phones`: Lists all registered test phones ordered by `createdAt DESC, phone ASC`.
- `POST /api/test-phones`: Registers a normalized E.164 phone number with an optional `label`.
- `PATCH /api/test-phones/:phone`: Updates the `label` of a registered test phone (blank strings normalize to `null`).
- `DELETE /api/test-phones/:phone`: Removes a phone from the test whitelist.

## Invariants

- Phone numbers are normalized at the input boundary via `phoneSchema` (E.164 without `+`).
- Registration runs inside a `ReadCommitted` transaction with `lockPhoneIdentityRaw(tx, phone)`, shared with customer creation, so a real customer (`isTest = false`) can never be registered as a test phone (`PHONE_IN_USE_BY_REAL_CUSTOMER`).
- Raw Prisma errors are intentionally discarded in the repository so phone numbers and labels are never leaked into server logs.
