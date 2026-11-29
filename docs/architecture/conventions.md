# Engineering Conventions

Shared coding, structure, and testing rules for `@naticake/backend` and `@naticake/frontend`.

---

## 1. Language, Formatting & Quality Gate

- **Code, comments, docs, commits, branches:** English.
- **End-user strings (UI labels, API error `message`, permission descriptions):** Spanish.
- **Prettier:** `singleQuote: true`, `semi: true`, `trailingComma: "all"`, `printWidth: 100`, `endOfLine: "lf"`.
- **Quality Gate:** Run `npm run check` from the repository root (`format:check`, `lint`, `typecheck`, `test`, `build`) before committing or opening a PR.

---

## 2. Backend Module Conventions

### Flat Module Layout (`apps/backend/src/modules/<name>/`)

```text
modules/<name>/
├── <name>.routes.ts       # Route paths and middleware order only
├── <name>.controller.ts   # HTTP layer: parse input, call service, respond
├── <name>.service.ts      # Business rules and orchestration (Express-free)
├── <name>.repository.ts   # Prisma queries & transactions (only Prisma importer)
├── <name>.schemas.ts      # Zod validation & normalization (single input boundary)
├── <name>.types.ts        # *Input (z.infer) and *Dto types
├── <name>.constants.ts    # Named limits and constants (zero internal imports)
├── <name>.errors.ts       # AppError factories with stable uppercase codes
├── <name>.module.ts       # Dependency composition returning an Express Router
├── index.ts               # Public API for cross-module imports (if consumed elsewhere)
├── README.md              # Module overview, endpoints, invariants (for complex modules)
└── __tests__/             # Unit and route tests for the module
```

- Create only the files a module actually needs.
- Keep modules flat until they exceed ~15 source files (excluding tests); then group cohesive sub-domains into subfolders (e.g. `orders/{creation,editing,payments,queries}`).
- `modules/` may import from `shared/`; `shared/` never imports from `modules/`.

### File Responsibilities

| File                   | Responsibility                                                     | Must NOT                                      |
| ---------------------- | ------------------------------------------------------------------ | --------------------------------------------- |
| `<name>.module.ts`     | Compose controller, middlewares, and permission guards             | Contain business logic                        |
| `<name>.routes.ts`     | Declare routes and middleware order                                | Validate payloads or call services            |
| `<name>.controller.ts` | Parse input with Zod, call service, send response                  | Hold business rules or touch Prisma           |
| `<name>.schemas.ts`    | Validate shape and normalize input (trim, lowercase)               | Query the database                            |
| `<name>.types.ts`      | `*Input` (inferred from schemas) and `*Dto` outputs                | Contain runtime logic                         |
| `<name>.constants.ts`  | Named limits and configuration values                              | Import other module files                     |
| `<name>.errors.ts`     | Domain `AppError` factories with stable codes                      | Know HTTP beyond `httpErrors`                 |
| `<name>.service.ts`    | Business rules, transactions orchestration, cache invalidation     | Import Express or validate raw formats        |
| `<name>.repository.ts` | Prisma queries, `DataScope` filtering, `Serializable` transactions | Normalize input or handle plaintext passwords |
| `__tests__/`           | Per-layer automated tests                                          | Import internals from other modules           |

### Dependency Direction & Data Shapes

Dependencies flow strictly downward:

```text
module ─► routes ─► controller ─► service ─► repository ─► shared/db
                        │            │
                        ▼            ▼
                     schemas       errors
                        ▲
                        │
      types (z.infer from schema)        constants (used by schemas & repository)
```

- `schemas` never imports from `types`; `types` infers input types from `schemas` as the single source of truth.
- **Zod TypeScript Rule:** Always place `.optional()` **after** `.transform(...)` on optional properties so TypeScript infers `prop?: T` rather than a required `prop: T | undefined`.
- **Cross-module imports:** Expose shared capabilities through `<module>/index.ts` (e.g. `auth/index.ts` exposing `invalidateUserCache`).
- **Three Data Shapes:**
  - `*Record` — Database row type derived from Prisma (`<name>.repository.ts`).
  - `*Input` — Validated request input inferred via `z.infer` (`<name>.types.ts`).
  - `*Dto` — HTTP response payload (`<name>.types.ts`).

### Adding a Backend Endpoint

1. Define the Zod schema (`z.strictObject`) in `<name>.schemas.ts` and infer its type in `<name>.types.ts`.
2. Add the data access function in `<name>.repository.ts` (enforcing `DataScope` / `isTest`).
3. Implement business rules in `<name>.service.ts` and domain errors in `<name>.errors.ts`.
4. Add the handler in `<name>.controller.ts` (never wrap in `try/catch`; let errors bubble to `errorHandler`).
5. Register the route in `<name>.routes.ts` (static paths must appear before `/:id`).
6. Write unit and route tests inside `__tests__/`.

---

## 3. Frontend Feature Conventions

### Feature Layout (`apps/frontend/src/features/<name>/`)

```text
features/<name>/
├── <Name>View.tsx         # Main screen component (PascalCase)
├── <name>.api.ts          # Endpoint functions wrapping lib/http.ts
├── <name>.hooks.ts        # Server-state hooks (no JSX)
├── <name>.store.ts        # Zustand store (when needed)
├── <name>.types.ts        # Contract mirror of backend DTOs (without Dto suffix)
├── <name>.constants.ts    # Limits, error codes, Spanish UI labels
├── <name>.utils.ts        # Pure helpers (formatting, validation)
├── components/            # Feature-scoped presentational components
└── __tests__/             # Feature unit tests
```

| File                  | Responsibility                                     | Must NOT                   |
| --------------------- | -------------------------------------------------- | -------------------------- |
| `<Name>View.tsx`      | Orchestrate screen layout, dialogs, and feedback   | Build URLs or call `fetch` |
| `components/*`        | Render UI and emit callbacks via props             | Know API paths             |
| `<name>.hooks.ts`     | Fetch data and expose `{ data, isLoading, error }` | Contain JSX                |
| `<name>.api.ts`       | One function per endpoint returning unwrapped data | Manage React state         |
| `<name>.types.ts`     | Mirror backend contract                            | Contain runtime logic      |
| `<name>.constants.ts` | Error codes, limits, Spanish UI strings            | Hold mutable state         |
| `lib/http.ts`         | Shared HTTP transport & `ApiError` normalization   | Know any feature           |

- Features never import from other features; promote shared components to `src/components/` and shared logic to `src/lib/` or `src/hooks/`.
- `components/` and `lib/` never import from `features/` (known exception: `lib/apiFetch.ts` imports `auth.store` to coordinate `401` session refresh; `auth.api.ts` uses raw `fetch` directly to avoid refresh cycles during login).
- Subfolders (`api/`, `store/`, `utils/`) are created only when a feature accumulates more than 3–4 files of the same role.

### Adding a Frontend Action

1. Add the method to `<feature>.api.ts` and types to `<feature>.types.ts`.
2. Expose reads via `<feature>.hooks.ts`, or mutations via `useFormSubmit` + `FormField`.
3. Map backend error `code` values to fields in `<feature>.constants.ts`.
4. Wire the action in `<Name>View.tsx` and child components under `components/`.
5. If adding a new screen, register it with `lazyView(...)` in `src/routes/router.tsx` and declare its permission in `src/routes/navigation.ts`.

---

## 4. Testing Conventions

- Place tests in `__tests__/` directly inside the folder they cover (`modules/<name>/__tests__/`, `shared/<area>/__tests__/`, `config/__tests__/`, `src/__tests__/`, `features/<name>/__tests__/`, `lib/__tests__/`, `routes/__tests__/`).
- Only create `__tests__/` when at least one test file exists.
- Naming: `<target>.test.ts` (or `.test.tsx`), with topic qualifiers when split (e.g. `auth.logout.routes.test.ts`).
- **Keep test helpers, mocks, and fixtures inside `__tests__/`** (e.g. `__tests__/helpers/`). Backend production builds (`tsconfig.build.json`) exclude `**/*.test.ts` and `**/__tests__/**`; helpers outside `__tests__/` would compile into `dist/`.
- Backend test imports point one level up with `.js` extensions (`../orders.service.js`).
- `vi.mock('...')` paths are plain strings and are not auto-updated by editors when moving files—always verify them manually.
- When partially mocking shared modules (e.g. `shared/context/index.js`), use `importOriginal` so runtime exports like `requestContextStore` stay intact.
- Keep Vitest isolation enabled (`isolate: true`) in `@naticake/backend` to prevent state leakage across mocked singletons (`orderEvents`, `env`, caches).
- Exception: `apps/backend/prisma/__tests__/seed.logic.test.ts` lives alongside `prisma/seed.ts`, outside `src/`.
