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
- **Testing:** Vitest + Testing Library (220+ frontend tests: feature utils, hooks, the API client, navigation, the auth store and screen tests such as Caja, Cocina, Métricas and the public page).

---

## 2. Folder Structure

```text
apps/frontend/src/
├── App.tsx, main.tsx, index.css
├── components/
│   ├── layout/              # AppLayout, MasterDetailLayout, PublicLayout, OfflineBanner
│   └── ui/                  # Button, Dialog, SidePanel, FormField, … and states/ (ListSkeleton, EmptyState, ErrorState…)
├── features/                # One folder per screen or domain, each with its README.md
│   ├── auth/                # Login and the in-memory session store
│   ├── pos/                 # Caja: checkout, manual entry, today's orders
│   ├── kitchen/             # Cocina (KDS) with live updates over SSE
│   ├── chats/               # WhatsApp inbox (human handoff)
│   ├── transfer-payments/   # Verify a bank transfer proof from the chat
│   ├── orders/              # Order history, detail panel, dialogs, order-form/ shared with the checkout
│   ├── customers/           # Customer directory and history
│   ├── catalog/             # Categories, products, images
│   ├── combos/              # POS combos
│   ├── events/              # Fairs and events
│   ├── metrics/             # Sales analytics
│   ├── settings/            # Opening hours, exceptions, bot settings, fortune cookie notes
│   ├── users/               # Staff accounts
│   ├── dev/                 # Test phones and API status (developer role)
│   ├── profile/             # The signed-in user
│   ├── notifications/       # Push notifications per device (Web Push)
│   ├── storefront/          # Public home page (/): menu, fortune cookie, order on WhatsApp
│   ├── privacy/             # Privacy policy (/privacidad)
│   └── error/               # Not found, access denied
├── hooks/                   # useRequest, usePolling, useInterval, usePanelParam, useDebounce…
├── lib/                     # HTTP client, ApiError, HTTP statuses, toasts, scroll lock
├── routes/                  # router.tsx, navigation.ts (route permissions), guards
└── utils/                   # currency and Bogota date helpers
```

Every feature folder has a `README.md` with its route and permission, screens, API calls and the
rules worth knowing. Shared UI decisions (page, panel or dialog; skeletons; copy) are in
[ui-patterns.md](ui-patterns.md).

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

- The UI switches on stable backend `code` values. The few status checks left (expired session,
  missing resource, conflict, no network) use `HTTP_STATUS` from `lib/http-status.ts`, never a
  bare number.
- Outside forms, `toApiError` and `apiErrorMessage` (`lib/api-error.ts`) turn anything thrown into
  an `ApiError` or its message, with the screen's fallback copy for errors that did not come from
  the API.
- Error codes and limits in `<feature>.constants.ts` mirror backend `<module>.errors.ts` and `<module>.constants.ts`.

---

## 5. API Proxy & Rewrites

- **Local (`vite.config.ts`):** Proxies `/api` to `http://localhost:3000` (stripping `/api`) and `/uploads` directly to `http://localhost:3000`.
- **Production (`apps/frontend/vercel.json`):** Rewrites `/api/*` to the Render backend (`naticake-backend`) and strips `/api`, keeping all browser requests same-origin without CORS.
