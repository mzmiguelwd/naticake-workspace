# Frontend Architecture

`apps/frontend` is a React 19 Progressive Web App (PWA) built with Vite, TypeScript, Tailwind CSS v4, React Router, and Zustand.

---

## 1. Tech Stack & Build Configuration

- **Framework:** React 19 + TypeScript (`tsc -b` project references).
- **Styling & Build:** Vite + `@tailwindcss/vite` + `vite-plugin-pwa`:
  - `registerType: 'autoUpdate'`, standalone display manifest (`#fff8f6` background, `#98443e` theme color).
  - Workbox precaches static assets (`js, css, html, ico, png, svg, woff2`) with `navigateFallback: 'index.html'` and `navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//]`.
- **Routing & Code Splitting:** `react-router-dom` (`createBrowserRouter`). Every route view in `src/routes/router.tsx` is lazy-loaded through a typed `lazyView` wrapper (`React.lazy<ComponentType>` + `<Suspense>`), eliminating oversized bundle warnings and speeding up initial PWA load.
- **State Management:** Zustand (`auth.store.ts`) kept strictly in memory (no `localStorage` or `sessionStorage` persistence for tokens).
- **Testing:** Vitest (50 frontend tests passing across hooks, API client, navigation, catalog utils, dev tools, and auth store).

---

## 2. Folder Structure

```text
apps/frontend/src/
├── App.tsx, main.tsx, index.css
├── components/              # Shared UI primitives reused across multiple features
│   ├── layout/              # AppLayout, PublicLayout, OfflineBanner
│   └── ui/states/           # Reusable loading, empty, error, success, conflict states (EC-01..09)
├── features/                # Domain-isolated feature folders
│   ├── auth/                # LoginView, auth.store, auth.api, auth.utils + __tests__/
│   ├── pos/                 # PosView (point of sale)
│   ├── kitchen/             # KitchenView (KDS)
│   ├── orders/              # OrdersView (list, detail, partial edits, payments, cancel)
│   ├── events/              # EventsView, EventDetailView
│   ├── catalog/             # CatalogView (categories, products, images) + __tests__/
│   ├── customers/           # CustomersView (search & order history)
│   ├── users/               # UsersView (staff management)
│   ├── metrics/             # MetricsView (reports & analytics)
│   ├── dev/                 # DevView (sandbox / TestPhone registry) + __tests__/
│   ├── profile/             # ProfileView (current session info)
│   └── error/               # NotFoundView (404)
├── hooks/                   # Shared React hooks (e.g. useDebounce) + __tests__/
├── lib/                     # Cross-cutting transport (apiFetch, http) + __tests__/
├── routes/                  # router.tsx, navigation.ts, route guards + __tests__/
└── types/                   # Global TypeScript declarations
```

---

## 3. Session & Permission Handling

### In-Memory Auth Store (`features/auth/auth.store.ts`)

- Access tokens live strictly in memory; `persist` middleware must never be added.
- On app boot, the store calls `POST /api/auth/refresh` (relying on the `HttpOnly` cookie) to restore any active session.
- `lib/apiFetch.ts` injects the `Authorization: Bearer <token>` header and, on a `401`, executes a single shared `authStore.refreshSession()` call across concurrent callers and retries the original request once (never loops).
- A rejected refresh (`401`) clears the local session; a network error preserves it. A session epoch counter guarantees an in-flight refresh or `/auth/me` response cannot reopen a session after logout.
- Logout always clears local state even if the server call fails.
- After login, session restore, or token renewal, the store calls `GET /api/auth/me` to populate `permissions` and `sandbox`. If `/auth/me` fails, the session stays open with `permissionsError` set and `reloadPermissions()` allows retry.
- `can(state, permission)` is the single permission check: `systemRole === 'ADMIN'` bypasses all permission checks; all other roles check `permissions`.

### Permission-Based Navigation (`routes/navigation.ts` & `routes/router.tsx`)

- `routes/navigation.ts` is the single source of truth: `ROUTE_PERMISSIONS` maps routes to permissions and `NAV_ITEMS` builds the menu from the same declaration.
- `ProtectedRoute` remembers the requested URL only when a session expired (`endedBy: 'expired'`). After a voluntary logout (`endedBy: 'user'`), the next login lands on the role's default screen.
- `PermissionRoute` renders the access-denied screen (`EC-05`) when an authenticated user lacks the required permission (never redirecting to `/login`), and renders a recoverable error if `/auth/me` failed.
- Active routes in `router.tsx`:
  - **Public (`PublicRoute` + `PublicLayout`):** `/login`, `/` -> `/login`
  - **Protected (`ProtectedRoute` + `AppLayout`):**
    - `/` -> redirects to `/pos`
    - Guarded by `PermissionRoute`: `/pos`, `/kitchen`, `/orders`, `/users`, `/customers`, `/metrics`, `/events`, `/events/:id`, `/dev`
    - Session-only / catalog: `/catalog`, `/profile`
  - **Fallback:** `*` (`NotFoundView`)
- Frontend guards improve UX only; real authorization is always enforced by the backend.

---

## 4. Data & Error Flow Inside a Feature

Example: `features/users/`.

```text
router.tsx (lazyView + Suspense)
   │
   ▼
UsersView.tsx ────── orchestrates screen state, open panels, success feedback
   ├─► users.hooks.ts ── server state (useUsersList, useAssignableRoles)
   │        ▼
   │   users.api.ts ──── `usersApi` object: one function per endpoint
   │        ▼
   │   lib/http.ts ───── base path (/api), JSON parsing, error mapping -> ApiError
   │        ▼
   │   lib/apiFetch.ts ─ attaches bearer token, handles single 401 refresh retry
   │        ▼
   │   /api/... ────────► backend
   └─► components/ ───── presentational UI receiving data & callbacks via props
                          (UsersFilters, UserCard, UserForm, EditUserForm, UserStatusConfirm)
```

### Error Handling Flow

```text
backend returns 4xx ─► request() throws ApiError { status, code, message, fieldErrors }
                             │
                             ▼
                   useFormSubmit ─► toFormErrors
                             │
             ┌───────────────┴────────────────┐
             ▼                                ▼
  field-level errors                  general form alert
  (VALIDATION_ERROR details or        (any unmapped error)
   mapped code, e.g.
   EMAIL_ALREADY_EXISTS -> email)
             │
             ▼
  FormField renders under each control (with aria-invalid & aria-describedby)
```

- The UI always switches on stable backend `code` values, never raw HTTP status codes.
- Error codes and limits in `<feature>.constants.ts` mirror backend `<module>.errors.ts` and `<module>.constants.ts`.

---

## 5. API Proxy & Rewrites

- **Local (`vite.config.ts`):** Proxies `/api` to `http://localhost:3000` (stripping `/api`) and `/uploads` directly to `http://localhost:3000`.
- **Production (`apps/frontend/vercel.json`):** Rewrites `/api/*` to the Render backend (`naticake-backend`) and strips `/api`, keeping all browser requests same-origin without CORS.
