# Deployment & CI/CD

## 1. Environments

| Environment    | Frontend                                 | API                                                                         | Database                                          | When It Deploys                    |
| -------------- | ---------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------- |
| **Local**      | `npm run dev:frontend` (Vite)            | `npm run dev:backend`                                                       | Docker Postgres 17 ([`local-db.md`](local-db.md)) | Manual                             |
| **Production** | Vercel (Root Directory: `apps/frontend`) | Render `naticake-backend` (Free) at `https://naticake-backend.onrender.com` | Supabase (Session pooler, port 5432)              | On push to `main`, after CI passes |

There is **no staging environment**. Supabase is the real production database; test data is isolated via the `isTest` flag and the `DEV` role. Never empty or truncate the production database once real data exists.

---

## 2. Branching & Release Strategy

- `feature/* -> develop`: **Squash merge** after code review and green CI.
- `develop -> main`: **Merge commit** after green CI; triggers the production deployment workflow.
- **Releases:** Tag each production release on `main` with an annotated tag following [Semantic Versioning](https://semver.org): `v1.0.0` is the first production release, then `v1.1.0` for features and `v1.0.1` for fixes. Bump `version` in the three `package.json` files in the same pull request.

---

## 3. Single `/api` Path (No CORS)

The browser always calls `/api/...` (`API_BASE_PATH` in `apps/frontend/src/lib/http.ts`; see [ADR 0003](../decisions/0003-same-origin-api.md)). The frontend needs no environment variables.

- **Local:** The Vite dev proxy (`apps/frontend/vite.config.ts`) forwards `/api` to `http://localhost:3000` (stripping `/api`) and `/uploads` to `http://localhost:3000`.
- **Production:** The rewrite in `apps/frontend/vercel.json` forwards `/api/*` to Render and strips `/api`. The backend intentionally enables no CORS.

---

## 4. CI/CD Pipeline (`.github/workflows/ci-cd.yaml`)

Uses `actions/checkout@v5` and `actions/setup-node@v5` (native Node.js 24 runtime, version pinned via `.nvmrc`). PR runs cancel superseded runs; pushes to `main` never cancel each other.

### Job 1: `ci` — `Lint, test and build` (Required Branch Protection Check)

Triggers on Pull Requests targeting `main` or `develop`, and on pushes to `main`:

1. Starts a disposable **PostgreSQL 17** service container (`postgres:17`, matching Supabase and `docker-compose.yaml`).
2. Installs dependencies (`npm ci --include=dev`).
3. Runs `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` across all workspaces.
4. Applies all migrations to the empty Postgres container (`npm run db:migrate:deploy --workspace=@naticake/backend`).
5. Executes `psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f apps/backend/prisma/sql/verify_init.sql` to verify CHECK constraints, triggers, partial indexes, and RLS before merge.

### Job 2: `deploy` — `Deploy to Render` (Push to `main` only)

Runs inside GitHub environment `production` with `concurrency: deploy-production` (`cancel-in-progress: false`) so migrations never overlap:

1. Installs dependencies (`npm ci --include=dev`).
2. Applies pending database migrations (`npm run db:migrate:deploy --workspace=@naticake/backend`) using `secrets.DIRECT_URL`.
3. Runs RBAC synchronization (`npm run db:sync-rbac --workspace=@naticake/backend`, which executes `prisma generate` first before running `prisma/sync-rbac.ts`).
4. Triggers the Render deploy hook pinned to the exact commit (`curl -fsS -X POST "${HOOK_URL}&ref=${GITHUB_SHA}"`). Render auto-deploy is disabled in `render.yaml`.
5. Polls `GET /health` (`vars.API_HEALTH_URL`) up to 40 times (15 s intervals, ~10 min max; 20 min job timeout) until `.version` matches `github.sha` (the app reports `APP_VERSION`, else `RENDER_GIT_COMMIT`, which Render sets automatically). If Render's build fails, `/health` keeps reporting the old SHA and the workflow fails—check the **Events** tab in Render.

### Migration Safety Rule

Migrations run **before** the new code goes live, so every migration must remain backward-compatible with the currently deployed code: **add before removing**, and drop obsolete columns/tables in a subsequent deploy. Never edit or rename an applied migration. Every new table must enable Row Level Security (RLS).

---

## 5. One-Time Platform Setup

### Render (`render.yaml`)

1. **New -> Blueprint** -> connect repository -> **Apply**.
   Keep the service name `naticake-backend` (a different name creates a new, empty service).
2. Populate the environment variables marked `sync: false`. The full list, with what each one
   is and where it lives, is in [`environment.md`](environment.md):
   - `DATABASE_URL` and `DIRECT_URL` (Supabase Session pooler, port 5432)
   - `ALLOWED_ORIGINS` (exact public frontend origins, comma-separated, no path or trailing slash, e.g. `https://naticake.app` (plus `https://naticake-workspace-frontend-three.vercel.app` while both domains serve the app) — never the Render domain; Vercel preview domains are blocked unless explicitly listed)
   - `IMAGE_STORAGE_SUPABASE_URL` and `IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY` (production uses `IMAGE_STORAGE_DRIVER=supabase` and `IMAGE_STORAGE_SUPABASE_BUCKET=menu-images`)
   - WhatsApp, Gemini and payments credentials when those features are turned on
3. Copy the Deploy Hook URL from **Settings -> Deploy Hook**.

### GitHub

1. **Settings -> Environments -> `production`:**
   - Secrets: `DIRECT_URL`, `RENDER_DEPLOY_HOOK_URL`
   - Variables: `API_HEALTH_URL`
2. **Settings -> Rules -> Rulesets:** `protect-main` and `protect-develop`. See [`github-repository-settings.md`](github-repository-settings.md).

### Vercel

1. Root Directory: `apps/frontend`
2. Node.js Version: `24.x` (matches `.nvmrc`)
3. No environment variables (the API path is fixed to `/api`; `vercel.json` rewrites it to Render).
4. `vercel.json` also sets the security headers (`nosniff`, `X-Frame-Options: DENY`,
   `Referrer-Policy`, `Permissions-Policy`), long-lived caching for the hashed `/assets/*` and
   no caching for the service worker. The Content Security Policy is enforced. A new external
   resource (a font, an image host, an API) must be added to it first, or the browser blocks it;
   to try a change safely, ship it as `Content-Security-Policy-Report-Only` and watch the console.

---

## 6. Operations, Rollbacks & Secrets

- **Render Free Plan Behavior:** Sleeps after 15 minutes without traffic; cold starts take ~1 minute (handled by the deploy polling loop). Upgrade to **Starter** ($7/month, always-on) before real customers rely on the WhatsApp bot (the first webhook after a sleep waits for the service to wake up).
- **Rolling Back:** Revert the offending commit on `main` and let the pipeline redeploy the previous code. Migrations only move forward; fix database issues with a new incremental migration.
- **Secret Rotation:** `DIRECT_URL` is stored in three places (Render `DIRECT_URL`, Render `DATABASE_URL`, and GitHub `production` secret `DIRECT_URL`). Rotate all three simultaneously whenever the Supabase password changes. Render's build also requires `DIRECT_URL` because `npm run build` runs `prisma generate` and `prisma.config.ts` requires it. `JWT_SECRET` is auto-generated by Render. Never commit secrets.
- **Adding a Second Environment Later:** Requires its own Supabase project, its own Render service, and its own GitHub environment. Never point two backends at the same database.

---

## 7. First Production Release (Clean Database)

The migrations were squashed into a single `init` before the first real release, because
production held no real data. The production schema is dropped and rebuilt once, in this order:

1. **Supabase, before merging to `main`:** in the SQL editor, drop and recreate the `public`
   schema (this also removes `_prisma_migrations`; Storage lives in its own schema and keeps its
   images):

   ```sql
   DROP SCHEMA public CASCADE;
   CREATE SCHEMA public;
   GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
   GRANT ALL ON SCHEMA public TO postgres, service_role;
   ```

2. **Render, environment** (see [`environment.md`](environment.md)): database, `ALLOWED_ORIGINS`,
   `TRUST_PROXY_HOPS=4` (from `render.yaml`), image storage, `PUBLIC_API_URL=https://naticake-backend.onrender.com`,
   the four `WHATSAPP_*` credentials, `WHATSAPP_CATALOG_ID` and `WHATSAPP_CATALOG_PRODUCT_LINK`.
   Leave `GEMINI_API_KEY` unset: production runs the guided menu only. To turn the free-text
   assistant on later, use a key from a Google Cloud project with billing enabled (paid terms for
   customers' messages) and add Google to the privacy policy. Leave `PRIVACY_POLICY_URL` unset: the greeting stays short and the `/privacidad`
   page is shared when a customer asks. Leave `PAYMENT_GATEWAY` and both `WOMPI_*` keys unset until the client
   activates Wompi: WhatsApp orders are paid by bank transfer meanwhile. The client pastes the
   Wompi keys in Render herself. Leave `TEST_PAYMENT_GATEWAY` unset too: test orders then follow
   the same transfer flow as real ones.
   If the service still has the old names, rename them with the same values:
   `SUPABASE_URL` → `IMAGE_STORAGE_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` →
   `IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` →
   `IMAGE_STORAGE_SUPABASE_BUCKET`. In Vercel, delete `VITE_API_URL` if it is still there.
   Push notifications: generate the keys once on your machine with
   `npx web-push generate-vapid-keys` and set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and
   `VAPID_SUBJECT` (`mailto:` plus a contact email). Without them nobody is notified.
3. **Merge `develop` into `main`:** the pipeline applies the `init` migration, syncs the RBAC
   catalog, deploys and waits for `/health` to report the new commit.
4. **Seed once, from your machine:** with the production `DATABASE_URL` / `DIRECT_URL` and the
   `INITIAL_ADMIN_*` values set only in that terminal session (never saved to a file), run
   `npm run db:seed --workspace=@naticake/backend`. It creates the first Admin. Sign in and change
   nothing else until step 7 passes.
5. **Meta:** for v1.0.0 the bot stays on Meta's test number (only the test phones added in Meta
   can write to it), and the public page sends customers to the shop's own WhatsApp, attended
   by hand. Point the webhook to `https://naticake-backend.onrender.com/webhooks/whatsapp` with
   the same `WHATSAPP_VERIFY_TOKEN`, and subscribe to `messages`. Moving the bot to the shop's
   number later means registering it in the app (WhatsApp → API Setup; it leaves the WhatsApp
   Business app on that phone, unless it goes through Coexistence with a solution provider), a
   System User token that does not expire, the privacy policy URL (`/privacidad`) in App
   settings → Basic, switching the app to Live, and the new number in
   `STOREFRONT_WHATSAPP_NUMBERS` (frontend).
6. **Supabase Storage:** confirm the bucket `menu-images` exists and is public.
7. **Smoke test:** sign in, register a test phone in `/dev`, place a WhatsApp order from it and
   pay it by transfer (send any image as the proof, confirm it from Chats); confirm it reaches
   Cocina with the `T-` prefix. In the
   Render logs, the `request completed` lines of requests that came through Vercel must show
   `forwardedHops` equal to `TRUST_PROXY_HOPS` (4, measured on the first deploy); if not, set it to the logged value, or the
   rate limits would key on a proxy instead of each client.
8. **Ajustes (app):** the Admin writes the transfer instructions (accounts, Nequi, Bre-B key,
   holder), checks the opening hours and the fortune cookie notes, and syncs the WhatsApp
   catalog. The Dev user is an ordinary user moved to the Dev role with SQL (the UI cannot assign
   it). Until then, the bot says the team will send how to pay.
9. **Tag the release** on `main` and publish it on GitHub (Releases -> Draft a new release ->
   choose the tag) with the highlights:

   ```bash
   git checkout main && git pull
   git tag -a v1.0.0 -m "Naticake v1.0.0: first production release"
   git push origin v1.0.0
   ```

10. **Headers:** with the live site open, the browser console must show no Content Security
    Policy violations (it is enforced since `v1.0.0`).
11. **Before a demo:** open `/api/health` a minute earlier, because the Free plan sleeps after
    15 idle minutes. Move to Starter before real customers rely on the bot.

Before handing the app to the client, clear the orders made in tests and demos with
[`reset-orders.md`](reset-orders.md), so the first real order is `#1`.

From here on the migration safety rule in section 4 applies: every new migration must be
backward compatible with the code that is running.
