# Auth

Login (`/login`) and the session store used by every screen.

- `auth.store.ts`: user, role and permissions in memory; `can()` / `useCan()` for permission checks.
- Access token in memory only; the refresh token lives in an httpOnly cookie (`/api/auth/refresh`).
- `LoginForm` shows the API's Spanish messages, including the lockout time after too many tries.

## Data

`POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me`.

## Code

Spanish copy in `auth.constants.ts` (`AUTH_MESSAGES`, `LOGIN_MESSAGES`). The password field is the
shared `components/ui/PasswordInput`.
