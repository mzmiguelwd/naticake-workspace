# Environment Variables

Every backend variable is validated at startup by `apps/backend/src/config/env.ts`: a missing or
invalid value stops the process with the variable's name (never its value). The templates are
[`apps/backend/.env.example`](../../apps/backend/.env.example) (tagged by block) and
[`apps/frontend/.env.example`](../../apps/frontend/.env.example) (the frontend needs none).

## Naming rule

- Name by **purpose** when the app has an abstraction with interchangeable providers:
  `IMAGE_STORAGE_DRIVER=local|supabase`, `PAYMENT_GATEWAY=wompi|fake`.
- Put the **provider** in the name when the value only makes sense for that provider, grouped
  under its purpose: `IMAGE_STORAGE_SUPABASE_URL`, `WOMPI_PRIVATE_KEY`, `WHATSAPP_ACCESS_TOKEN`.
- Standard names stay standard: `DATABASE_URL` (any PostgreSQL), `DIRECT_URL` (Prisma's name for
  the non-pooled connection), `NODE_ENV`, `PORT`.

## Where each variable lives

Legend: ✅ set it · 🔒 secret (never in git, never in logs) · auto = set by the platform ·
— = not used there.

| Variable                                                                    | Local `.env`              | CI (workflow) | Render (backend)              | GitHub `production` |
| --------------------------------------------------------------------------- | ------------------------- | ------------- | ----------------------------- | ------------------- |
| `NODE_ENV`                                                                  | `development`             | `test`        | `production`                  | —                   |
| `PORT`                                                                      | `3000`                    | `3000`        | auto (do not set)             | —                   |
| `LOG_LEVEL`                                                                 | `debug`                   | `error`       | `info`                        | —                   |
| `APP_VERSION`                                                               | —                         | —             | — (`RENDER_GIT_COMMIT` auto)  | —                   |
| `DATABASE_URL`                                                              | Docker                    | dummy         | ✅ 🔒 Supabase pooler         | —                   |
| `DIRECT_URL`                                                                | Docker                    | dummy         | ✅ 🔒 Supabase pooler         | ✅ 🔒 (migrations)  |
| `JWT_SECRET`                                                                | ✅ 🔒 your own            | dummy         | auto-generated 🔒             | —                   |
| `ALLOWED_ORIGINS`                                                           | optional                  | —             | ✅ required (Vercel URL)      | —                   |
| `TRUST_PROXY_HOPS`                                                          | `0`                       | —             | ✅ required (`4`)             | —                   |
| `IMAGE_STORAGE_DRIVER`                                                      | `local` or `supabase`     | —             | `supabase` (required)         | —                   |
| `IMAGE_STORAGE_LOCAL_DIR`                                                   | optional (`uploads`)      | —             | —                             | —                   |
| `IMAGE_STORAGE_SUPABASE_URL`                                                | with `supabase`           | —             | ✅                            | —                   |
| `IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY`                                   | with `supabase` 🔒        | —             | ✅ 🔒                         | —                   |
| `IMAGE_STORAGE_SUPABASE_BUCKET`                                             | `menu-images-dev`         | —             | `menu-images`                 | —                   |
| `INITIAL_ADMIN_USERNAME` / `_PASSWORD`                                      | for `db:seed` 🔒          | —             | — (seed runs from your shell) | —                   |
| `WHATSAPP_VERIFY_TOKEN`, `_APP_SECRET`, `_ACCESS_TOKEN`, `_PHONE_NUMBER_ID` | optional 🔒 (test number) | —             | ✅ 🔒 (all four or none)      | —                   |
| `WHATSAPP_GRAPH_API_VERSION`                                                | optional                  | —             | optional                      | —                   |
| `WHATSAPP_CATALOG_ID`                                                       | optional                  | —             | ✅                            | —                   |
| `WHATSAPP_CATALOG_PRODUCT_LINK`                                             | optional (public https)   | —             | ✅                            | —                   |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` 🔒, `VAPID_SUBJECT`                 | optional (local pair)     | —             | ✅ (all three or none)        | —                   |
| `PRIVACY_POLICY_URL`                                                        | — (public https only)     | —             | optional (unset today)        | —                   |
| `GEMINI_API_KEY`                                                            | optional 🔒               | —             | unset (guided menu only) 🔒   | —                   |
| `GEMINI_MODEL`, `_FALLBACK_MODELS`, `_THINKING_LEVEL`, `_TIMEOUT_MS`        | optional                  | —             | optional                      | —                   |
| `PAYMENT_GATEWAY`                                                           | `fake` (or unset)         | —             | `wompi` (when keys exist)     | —                   |
| `WOMPI_PRIVATE_KEY`, `WOMPI_EVENTS_SECRET`                                  | sandbox 🔒                | —             | ✅ 🔒 with `wompi`            | —                   |
| `WOMPI_API_URL`                                                             | optional                  | —             | optional                      | —                   |
| `PUBLIC_API_URL`                                                            | your tunnel               | —             | Render URL                    | —                   |
| `TEST_PAYMENT_GATEWAY` (test orders only)                                   | —                         | —             | unset (local demo only)       | —                   |
| `RENDER_DEPLOY_HOOK_URL`                                                    | —                         | —             | —                             | ✅ 🔒 (deploy)      |
| `API_HEALTH_URL` (variable, not secret)                                     | —                         | —             | —                             | ✅ (deploy)         |

**Vercel (frontend):** no environment variables. The API path is fixed to `/api` and
`apps/frontend/vercel.json` rewrites it to Render ([ADR 0003](../decisions/0003-same-origin-api.md)).

## Rules the validation enforces

- Production requires `ALLOWED_ORIGINS`, `TRUST_PROXY_HOPS` and `IMAGE_STORAGE_DRIVER=supabase`.
- `IMAGE_STORAGE_DRIVER=supabase` requires its URL and service role key.
- The four WhatsApp credentials go together. `WHATSAPP_CATALOG_PRODUCT_LINK` must be a public
  https URL (Meta drops localhost links and the products become unsendable).
- `PAYMENT_GATEWAY=wompi` requires both `WOMPI_*` keys; Wompi keys without the gateway are an
  error (keys alone never turn payments on). `PAYMENT_GATEWAY=fake` requires `PUBLIC_API_URL` and
  is refused in production. `TEST_PAYMENT_GATEWAY=fake` (also `PUBLIC_API_URL`) simulates the
  checkout for test orders only and is allowed in production (real orders never get its links),
  but production leaves it unset so test orders follow the real transfer flow.

## Rotating a secret

Change it at the source (Supabase, Meta, Google, Wompi), then everywhere it is stored: the
database password lives in Render `DATABASE_URL`, Render `DIRECT_URL` and the GitHub `production`
secret `DIRECT_URL`. Render restarts the service when a variable changes.
