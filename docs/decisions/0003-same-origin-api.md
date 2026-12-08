# 0003 · The frontend calls the API on its own origin (`/api`)

- **Status:** Accepted (2026-12-08)

## Context

The refresh token lives in an `httpOnly` cookie. A cross-site API (`*.onrender.com` called from
`*.vercel.app`) would need CORS with credentials and third-party cookies, which browsers
increasingly block.

## Decision

The browser always calls `/api/...` on the frontend's origin. In development the Vite dev
server proxies it to the backend; in production `vercel.json` rewrites it to Render. The path is
a constant (`API_BASE_PATH` in `apps/frontend/src/lib/http.ts`), not an environment variable,
and the backend enables no CORS.

## Consequences

- The frontend build needs no environment variables (`VITE_API_URL` was removed).
- The backend URL lives in one place per environment: `vite.config.ts` and `vercel.json`.
- Product images under `/uploads` follow the same proxy path.
