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

## Flujo de comunicación dentro de una feature

Ejemplo: `features/users/`.

### Recorrido de una acción del usuario

```
router.tsx ─► UsersView.tsx ─ orquesta la pantalla: qué panel está abierto, mensajes de éxito
                 │
                 ├─► users.hooks.ts ─ estado de servidor: lista, filtros, cargos (useUsersList, useAssignableRoles)
                 │        │
                 │        ▼
                 │   users.api.ts ─ objeto `usersApi`: una función por endpoint
                 │        │
                 │        ▼
                 │   lib/http.ts ─ `request`: ruta base, JSON, errores → ApiError
                 │        │
                 │        ▼
                 │   lib/apiFetch.ts ─ añade el token y renueva la sesión ante un 401
                 │        │
                 │        ▼
                 │   /api/... ─► backend
                 │
                 └─► components/ ─ piezas de UI que reciben datos y callbacks por props
                        UsersFilters, UserCard, UserForm, EditUserForm, UserStatusConfirm
```

### Responsabilidad de cada archivo

| Archivo              | Responsabilidad                                            | No debe                        |
| -------------------- | ---------------------------------------------------------- | ------------------------------ |
| `UsersView.tsx`      | Orquestar la pantalla y decidir qué se muestra             | Armar URLs ni llamar a `fetch` |
| `components/*`       | Mostrar datos y emitir eventos por props                   | Conocer rutas de la API        |
| `users.hooks.ts`     | Cargar datos y exponer estado (`isLoading`, `error`)       | Contener JSX                   |
| `users.api.ts`       | Una función por endpoint; devuelve el dato ya desenvuelto  | Manejar estado de React        |
| `users.types.ts`     | Espejo del contrato del backend (sin sufijo `Dto`)         | Contener lógica                |
| `users.constants.ts` | Límites, códigos de error, etiquetas y mensajes de usuario | Contener estado                |
| `lib/http.ts`        | Transporte común de toda la API                            | Conocer ninguna feature        |

### Dependencias

```
UsersView ─► components ─► hooks ─► api ─► lib/http ─► lib/apiFetch
     │            │          │
     └────────────┴──────────┴──► constants, types
```

- Una feature no importa de otra feature. Si dos la necesitan, sube a `components/` o `lib/`.
- `components/` y `lib/` no importan de `features/`.
- Excepción conocida: `lib/apiFetch.ts` importa `auth.store`, y `auth.api.ts` usa `fetch`
  directo a propósito para no crear un ciclo ni renovar la sesión en el propio login.

### Recorrido de un error

```
backend responde 4xx ─► request() lanza ApiError { status, code, message, fieldErrors }
                              │
                              ▼
                    useFormSubmit ─► toFormErrors
                              │
              ┌───────────────┴────────────────┐
              ▼                                ▼
   errores por campo                    mensaje general
   (details de VALIDATION_ERROR,        (cualquier otro error)
    o `code` mapeado a un campo,
    ej. EMAIL_ALREADY_EXISTS → email)
              │
              ▼
   FormField los muestra bajo cada control (con aria-invalid y aria-describedby)
```

- La UI reacciona por `code`, nunca por el estado HTTP.
- Los códigos y límites de `users.constants.ts` son espejo del backend
  (`users.errors.ts` y `users.constants.ts`). Si cambian allí, cambian aquí.

### Cómo añadir una acción nueva

1. Añade el método a `usersApi` en `users.api.ts` (con el tipo de entrada en `users.types.ts`).
2. Si es una carga de datos, expónla desde un hook en `users.hooks.ts`.
3. Si es una acción con formulario, usa `useFormSubmit` y `FormField`, y mapea sus códigos de error a campos en `users.constants.ts`.
4. Conecta la acción en `UsersView.tsx` y, si hace falta, crea el componente en `components/`.
5. Textos para el usuario en español; nombres, códigos y comentarios en inglés.
