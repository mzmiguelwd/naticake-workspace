# Despliegue de Naticake (HT-04)

## Ambientes

| Ambiente            | API                                        | Base de datos                           | Cuándo se despliega             |
| ------------------- | ------------------------------------------ | --------------------------------------- | ------------------------------- |
| Local               | `npm run dev`                              | Postgres en Docker (`docs/LOCAL_DB.md`) | —                               |
| En línea (hoy)      | Render `naticake-api-staging` (Free)       | Proyecto único de Supabase              | Automático al integrar a `main` |
| Producción (futuro) | Render `naticake-api-production` (Starter) | Segundo proyecto de Supabase            | Aprobación manual               |

Mientras no existan clientes reales, el único ambiente en línea es `staging` y todo lo que se pruebe en él se
hace con el modo sandbox (`isTest`). El backend **no** va en Vercel: usa colas, SSE y un webhook que necesitan
un proceso siempre encendido.

> Con una sola base de datos, **no se despliega un segundo servicio backend** sobre ella: ambos compartirían
> la cola pg-boss y procesarían trabajos de forma cruzada.

## Flujo del pipeline (`.github/workflows/ci-cd.yml`)

1. **Pull Request** → `quality`: lint, tipos, pruebas, build, migraciones desde cero sobre un Postgres limpio,
   verificación de las reglas de integridad y arranque de la versión compilada.
2. **Merge a `main`** → `quality` → `deploy-staging` (migra, despliega, comprueba `/health`).
3. `deploy-production` permanece apagado hasta que exista producción (`PRODUCTION_ENABLED = true`).

Las migraciones corren **antes** de arrancar la nueva versión. Deben ser compatibles con el código anterior:
columnas nuevas opcionales o con valor por defecto; los borrados se hacen en dos despliegues.

## Configuración inicial (una sola vez)

### Render

1. New → Blueprint → conectar el repositorio → Apply (lee `render.yaml`; hoy crea solo el servicio staging).
2. Completar `DATABASE_URL`, `DIRECT_URL` (Session pooler de Supabase, puerto 5432) y `CORS_ORIGINS`.
3. Settings → Deploy Hook → copiar la URL.

### GitHub

1. Settings → Environments → crear `staging` con:
   - Secret `DIRECT_URL` (cadena de Supabase)
   - Secret `RENDER_DEPLOY_HOOK_URL`
   - Variable `API_URL` (ej. `https://naticake-api-staging.onrender.com`)
2. Settings → Branches → regla para `main`: exigir Pull Request y el check **Calidad**.

## Cuando llegue producción

1. Segundo proyecto de Supabase (o plan Pro) y descomentar el bloque `production` de `render.yaml`.
2. Entorno `production` en GitHub (con "Required reviewers"), sus secrets/variable y `PRODUCTION_ENABLED = true`.

## Secretos

Nunca en el repositorio. `JWT_SECRET` lo genera Render.
