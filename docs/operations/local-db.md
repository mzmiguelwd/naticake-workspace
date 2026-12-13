# Local Database (Docker)

Use the local PostgreSQL 17 container to develop, run integration tests, and **rehearse migrations** without touching the production Supabase database. It does not replace the deployed environment: Render cannot reach your local machine.

---

## 1. Requirements

- **Docker Desktop** (with WSL 2 on Windows), or a native PostgreSQL 17 installation using the same connection string.
- Keep `image: postgres:17` in `docker-compose.yaml` aligned with Supabase's major version (`select version();` in the Supabase SQL Editor) and the disposable Postgres 17 service in `.github/workflows/ci-cd.yaml`.

---

## 2. Daily Workflow

```powershell
npm run db:up                                              # start Postgres on 127.0.0.1:5433 and wait until healthy
npm run db:migrate:deploy --workspace=@naticake/backend    # apply migrations
npm run db:seed --workspace=@naticake/backend              # initial permissions and roles (idempotent)
npm run db:sync-rbac --workspace=@naticake/backend         # sync RBAC catalog (also runs in CI deploy)
npm run dev:backend
```

- **Product Images:** Local development defaults to `IMAGE_STORAGE_DRIVER="local"`. Uploaded images are stored under `apps/backend/uploads/` (gitignored) and served via the Vite `/uploads` proxy. In production, `IMAGE_STORAGE_DRIVER="supabase"` stores them in Supabase Storage (`IMAGE_STORAGE_SUPABASE_URL`, `IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY`, `IMAGE_STORAGE_SUPABASE_BUCKET="menu-images"`).
- **Creating New Migrations:** Run `npm run db:migrate:dev` locally. Local Postgres permits creating Prisma's shadow database, which Supabase restricts.

### Verify Integrity Rules Locally

Check all CHECK constraints, triggers, partial indexes, and RLS policies:

```powershell
docker compose exec db psql -U postgres -d naticake -v ON_ERROR_STOP=1 -f /sql/verify_init.sql
```

_(GitHub Actions runs this exact check automatically on every Pull Request against a clean Postgres 17 container.)_

---

## 3. Start From Scratch

Deletes the local Docker volume and recreates both `naticake` and `naticake_test`:

```powershell
docker compose down -v
npm run db:up
```

---

## 4. Integration Test Database (`naticake_test`)

Created automatically when the Docker volume is first initialized via `docker/postgres-init/01-create-test-db.sql`.

- **Connection string:** `postgresql://postgres:postgres@localhost:5433/naticake_test`
- If your volume already existed before the init script was added, create it manually:
  ```powershell
  docker compose exec db psql -U postgres -c "CREATE DATABASE naticake_test;"
  ```

---

## 5. Rehearse a Migration Against a Copy of Production Data

Before merging a delicate schema migration, rehearse it locally against a dump of Supabase:

```powershell
# 1) Copy the remote database from inside the container (ensures matching pg_dump version)
docker compose exec db pg_dump "<Supabase DIRECT_URL>" --no-owner --no-privileges --schema=public -Fc -f /tmp/remote.dump

# 2) Restore into a disposable local database
docker compose exec db psql -U postgres -c "DROP DATABASE IF EXISTS naticake_rehearsal" -c "CREATE DATABASE naticake_rehearsal"
docker compose exec db pg_restore -U postgres -d naticake_rehearsal --no-owner /tmp/remote.dump
# Warnings such as "schema public already exists" are expected.

# 3) Apply pending migrations against the copy
$env:DIRECT_URL = "postgresql://postgres:postgres@localhost:5433/naticake_rehearsal"
npm run db:migrate:deploy --workspace=@naticake/backend

# 4) Verify everything works, then clean up immediately
Remove-Item Env:DIRECT_URL
docker compose exec db psql -U postgres -c "DROP DATABASE naticake_rehearsal"
docker compose exec db rm /tmp/remote.dump
```

The dump contains real customer data (phone numbers): never commit it (`*.dump` is gitignored), never keep it on disk after testing, and always clear `DIRECT_URL` from your shell in step 4.
