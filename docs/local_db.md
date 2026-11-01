# Local database (Docker)

Use it to develop and to **rehearse migrations** without touching the remote database. It does
not replace the deployed environment: a service running on Render cannot reach your machine.

## Requirements

- Docker Desktop (on Windows, with WSL 2). Without Docker, install native PostgreSQL 17 and use
  the same connection string.
- The major version in `image: postgres:17` must match Supabase. Check it in the Supabase SQL
  Editor with `select version();` and, if it differs, change the number in `docker-compose.yaml`
  (CI does not use Postgres).

## Daily use

```powershell
npm run db:up                                              # start and wait until healthy
npm run db:migrate:deploy --workspace=@naticake/backend    # apply migrations
npm run db:seed --workspace=@naticake/backend              # permissions and roles (idempotent)
npm run dev:backend
```

For product images, local development uses `IMAGE_STORAGE_DRIVER="local"` (the default).
Image files are saved under `apps/backend/uploads/` and served through the frontend proxy;
they are independent of the Docker database and are ignored by Git. To enable Supabase
Storage in the final deployment, set `IMAGE_STORAGE_DRIVER="supabase"` and provide
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the backend environment. The bucket name
defaults to `menu-images` and can be overridden with `SUPABASE_STORAGE_BUCKET`.

`npm run db:migrate:dev` (creates new migrations) works locally because local Postgres allows
creating the shadow database that Supabase did not.

Verify the integrity rules (CHECK, trigger, partial index, RLS):

```powershell
docker compose exec db psql -U postgres -d naticake -v ON_ERROR_STOP=1 -f /sql/verify_init.sql
```

CI does not run this script yet.

## Start from scratch

This deletes all local data:

```powershell
docker compose down -v
npm run db:up
```

## Integration tests

The `naticake_test` database is created only when the data volume is first initialized (see
`docker/postgres-init/01-create-test-db.sql`). Connection string:
`postgresql://postgres:postgres@localhost:5433/naticake_test`

## Rehearse a migration with real data

Before merging a delicate migration, try it on a copy of the remote database:

```powershell
# 1) Copy the remote database. It runs inside the container, so pg_dump has the right version.
docker compose exec db pg_dump "<Supabase DIRECT_URL>" --no-owner --no-privileges --schema=public -Fc -f /tmp/remote.dump

# 2) Create a rehearsal database from that copy
docker compose exec db psql -U postgres -c "DROP DATABASE IF EXISTS naticake_rehearsal" -c "CREATE DATABASE naticake_rehearsal"
docker compose exec db pg_restore -U postgres -d naticake_rehearsal --no-owner /tmp/remote.dump
# Warnings such as "schema public already exists" are expected.

# 3) Apply the new migrations to the copy
$env:DIRECT_URL = "postgresql://postgres:postgres@localhost:5433/naticake_rehearsal"
npm run db:migrate:deploy --workspace=@naticake/backend

# 4) Check that everything works, then clean up
Remove-Item Env:DIRECT_URL
docker compose exec db psql -U postgres -c "DROP DATABASE naticake_rehearsal"
docker compose exec db rm /tmp/remote.dump
```

The copy contains real customer data (phone numbers): never commit it and do not keep it on
your machine. `*.dump` is already in `.gitignore`. Do not leave `DIRECT_URL` set in your shell
after the rehearsal; step 4 clears it.
