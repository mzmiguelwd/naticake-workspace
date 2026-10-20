# Base de datos local (Docker)

Sirve para desarrollar y para **ensayar migraciones** sin tocar la base remota. No reemplaza al ambiente
en línea: un servicio desplegado en Render no puede conectarse a tu equipo.

## Requisitos

- Docker Desktop (en Windows, con WSL 2). Sin Docker: instala PostgreSQL 17 nativo y usa la misma cadena.
- La versión mayor de `image: postgres:17` debe coincidir con la de Supabase. Compruébalo en el SQL Editor
  de Supabase con `select version();` y, si es otra, cambia el número en `docker-compose.yml` y en
  `.github/workflows/ci-cd.yml`.

## Uso diario

```bash
docker compose up -d --wait db                        # iniciar
npm run db:migrate:deploy --workspace=@naticake/backend   # aplicar migraciones
# ...ejecuta aquí tu seed de permisos y cargos...
npm run dev --workspace=@naticake/backend
```

En local sí funciona `npm run db:migrate:dev` (genera migraciones): Postgres local permite crear la base
"sombra" que Supabase no dejaba crear.

Verificar las reglas de integridad (mismo script que el CI):

```bash
docker compose exec db psql -U postgres -d naticake -v ON_ERROR_STOP=1 -f /sql/verify_init.sql
```

## Empezar de cero

```bash
docker compose down -v && docker compose up -d --wait db
```

## Pruebas de integración

Usan la base `naticake_test` (se crea sola):
`postgresql://postgres:postgres@localhost:5433/naticake_test`

## Ensayo de una migración con datos reales (el "staging" local)

Antes de mergear una migración delicada, pruébala sobre una copia de la base remota:

```bash
# 1) Copia de la base remota (se ejecuta dentro del contenedor: así el pg_dump es de la versión correcta)
docker compose exec db pg_dump "<DIRECT_URL de Supabase>" --no-owner --no-privileges --schema=public -Fc -f /tmp/remote.dump

# 2) Base de ensayo con esa copia
docker compose exec db psql -U postgres -c "DROP DATABASE IF EXISTS naticake_rehearsal" -c "CREATE DATABASE naticake_rehearsal"
docker compose exec db pg_restore -U postgres -d naticake_rehearsal --no-owner /tmp/remote.dump
# (avisos como "schema public already exists" son normales)

# 3) Aplica las migraciones nuevas sobre esa copia
#    PowerShell: $env:DIRECT_URL="postgresql://postgres:postgres@localhost:5433/naticake_rehearsal"
#    bash:       export DIRECT_URL=postgresql://postgres:postgres@localhost:5433/naticake_rehearsal
npm run db:migrate:deploy --workspace=@naticake/backend

# 4) Revisa que todo funcione y limpia
docker compose exec db psql -U postgres -c "DROP DATABASE naticake_rehearsal"
docker compose exec db rm /tmp/remote.dump
```

La copia contiene datos reales de clientes (teléfonos): no la subas a git ni la dejes en tu equipo.
Agrega `*.dump` al `.gitignore`.
