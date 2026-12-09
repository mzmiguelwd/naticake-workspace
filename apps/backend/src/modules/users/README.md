# Users Module

Manages staff user profiles, role assignments, and account activation status.

## Endpoints

- `GET /api/users/me`: Returns the authenticated user's profile (`Cache-Control: no-store`). Accessible to any authenticated user.
- `GET /api/users/roles`: Lists roles assignable from the UI (excludes `DEV`). Requires `users:manage`.
- `GET /api/users`: Paginated list of users with optional `roleId` and `status` (`active` | `inactive`) filters. Requires `users:manage`.
- `POST /api/users`: Creates a new staff user with an Argon2id password hash. Requires `users:manage`.
- `PATCH /api/users/:id`: Updates a user's `name`, `email`, `roleId`, and/or `password`. Requires `users:manage`.
- `PATCH /api/users/:id/status`: Activates or deactivates a user. Requires `users:manage`.
- `DELETE /api/users/:id`: Permanently deletes a user with no business records (orders, payments, audit entries); otherwise it must be deactivated. A user cannot delete themselves, `DEV` users are protected and the last active `ADMIN` cannot be deleted. Requires `users:manage`.

## Invariants

- `DEV` is reserved for technical support and can never be assigned through this module (`ASSIGNABLE_ROLE_FILTER`).
- Role changes and deactivations run under a pessimistic lock on the `ADMIN` role (`lockAdminRoleForUpdateRaw`) so concurrent requests cannot leave the system without at least one active `ADMIN`.
- Changing a user's role, password, or deactivating them revokes all their active refresh tokens within the same transaction.
- `invalidateUserCache` is called after confirmed mutations so `auth` never serves stale roles, names, or active flags.
- `passwordHash` is never selected or returned in any response.
