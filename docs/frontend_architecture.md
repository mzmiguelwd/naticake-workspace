## Estructura de carpetas y convención de tests

```
src/
  App.tsx, main.tsx, index.css
  components/            ← piezas de UI compartidas entre features
    layout/              ← AppLayout, PublicLayout, OfflineBanner
    ui/states/           ← estados reutilizables (carga, error, vacío, éxito, conflicto)
  features/              ← una carpeta por funcionalidad
  lib/                   ← utilidades transversales (apiFetch) + __tests__/
  routes/                ← router y guardas de acceso + __tests__/
  types/                 ← tipos globales
```

### Features (`src/features/<nombre>/`)

```
features/<nombre>/
  <Nombre>View.tsx         ← vista principal (PascalCase), en la raíz
  <nombre>.api.ts          ← llamadas al backend
  <nombre>.store.ts        ← estado global (Zustand), si existe
  <nombre>.types.ts        ← tipos de la feature
  <nombre>.utils.ts        ← helpers puros (formateo, validaciones), si existen
  components/              ← piezas de UI usadas por la vista
  __tests__/               ← tests de la feature
```

Reglas:

- El **sufijo con punto** indica el rol del archivo (`.api`, `.store`, `.types`, `.utils`). Es la misma convención del backend.
- Los componentes `.tsx` usan PascalCase. Los `.ts` usan `<nombre>.<rol>.ts`.
- Solo se crean los archivos y carpetas que la feature necesita. Una feature con una sola vista no necesita `components/`.
- Un componente que usan **varias features** se mueve a `src/components/`. Mientras lo use una sola, vive en su feature.
- Subcarpetas `api/`, `store/` o `utils/` solo cuando una feature acumule más de 3 o 4 archivos del mismo tipo.

### Tests

- Van en `__tests__/` junto al código que prueban: `features/<nombre>/__tests__/`, `lib/__tests__/`, `routes/__tests__/`.
- Se nombran `<archivo>.test.ts` (o `.test.tsx`).
- Los helpers y mocks de test se guardan dentro de `__tests__/`.
- Los imports dentro de `__tests__/` apuntan un nivel arriba (`../auth.store`). Las rutas de `vi.mock('...')` hay que revisarlas a mano al mover archivos.
- El `tsconfig.app.json` incluye todo `src`, así que los tests se tipan igual que el resto del código, y no entran al bundle de Vite porque nadie los importa.
