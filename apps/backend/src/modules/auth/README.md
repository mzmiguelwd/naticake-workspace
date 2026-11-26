# Auth Module

Handles user authentication, session issuance and rotation (JWT + `HttpOnly` refresh cookie), RBAC guards, and `RequestContext` initialization.

## Endpoints

- `POST /api/auth/login`: Validates credentials (Argon2id), sets the `refreshToken` cookie, and returns `{ accessToken, expiresIn, user }`.
- `POST /api/auth/refresh`: Rotates the `refreshToken` cookie atomically and issues a new session. Protected by `originGuard` and rate limiting.
- `POST /api/auth/logout`: Idempotently revokes the current refresh token and clears the cookie. Protected by `originGuard` and rate limiting.
- `GET /api/auth/me`: Returns `{ user, role, permissions }` for the authenticated caller.

## Architecture

- `auth.routes.ts` / `auth.controller.ts`: HTTP transport, cookie management, and `Cache-Control: no-store` enforcement.
- `auth.service.ts` / `auth.tokens.ts`: Login timing-attack mitigation (`DUMMY_PASSWORD_HASH`), HS256 JWT signing/verification, SHA-256 refresh token hashing, grace window (`REFRESH_GRACE_WINDOW_MS`), and reuse detection.
- `auth.middleware.ts` / `auth.cache.ts` / `auth.permissions.ts`: `authenticate` verifies the Bearer JWT, loads user/permissions through a per-process TTL cache, and opens the `AsyncLocalStorage` `RequestContext`. Exports `requirePermission` and `requireAdmin`.
- `auth.origin-guard.ts` / `auth.rate-limit.ts`: CSRF origin validation for cookie routes and per-IP/email rate limiting.
- `auth.repository.ts`: Prisma data access and transactional refresh token rotation.

## Invariants

- `refreshToken` travels only in an `HttpOnly`, `SameSite=Strict`, `Path=/api/auth` cookie — never in response bodies.
- `isTest` in `RequestContext` is derived strictly from `user.role.systemRole === 'DEV'`, never from client input.
- Reusing a rotated refresh token outside the grace window revokes all active refresh tokens for that user.
- Inactive users (`isActive = false`) are rejected across `login`, `refresh`, and `authenticate`, including `ADMIN`.
- `ADMIN` bypasses explicit permission rows via `hasPermission` and `requireAdmin`.
