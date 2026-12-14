# Enterprise Audit (December 2026)

Goal: take Naticake from an academic project to a codebase the team can publish and present
as real work experience. The audit runs on the `refactor/audit` branch, one phase or module at a
time: findings and proposal first, approval, change, `npm run check`, one commit.

Decisions taken along the way are recorded as ADRs in [`../decisions/`](../decisions/).

## Ground rules

- Code, comments, commits and documentation in **English**; user-facing copy in **Spanish**.
- No behavior change without approval. Refactors keep the test suite green at every commit.
- Each module ends with an up-to-date `README.md` (backend modules and frontend features alike).

## Phases and status

Legend: ✅ done · 🟡 in progress · ⬜ pending

| #   | Phase                                                                                        | Status |
| --- | -------------------------------------------------------------------------------------------- | ------ |
| 0   | Baseline: branch, audit plan, ADR log                                                        | ✅     |
| 1   | Public repository readiness: secrets, licensing, security policy, GitHub settings            | ✅     |
| 2   | Environment variables: naming, local/CI/production matrix, where each one lives              | ✅     |
| 3   | UI patterns guide: page vs panel vs dialog, skeletons, empty/error states, shared components | ✅     |
| 4   | Backend audit, module by module                                                              | ✅     |
| 5   | Frontend audit, feature by feature                                                           | ✅     |
| 6   | Cross-cutting: duplication, performance, lint rules that prevent regressions                 | ✅     |
| 7   | Portfolio presentation: showcase README, screenshots, architecture diagram, case study       | ✅     |

After the audit: production deployment (new environment matrix) and the Wompi payment gateway.

## Phase 1 findings so far

- **Secrets in history:** scanned all 205 commits for Meta tokens, Supabase JWTs, Wompi and
  Gemini keys and remote database URLs with passwords. None found. `.env` files were never
  committed. Phone numbers in code are placeholders (`573001234567`). No customer photos in git.
- **Authorship:** 10 contributors. Publishing needs the team's agreement.
- **Brand:** Naticake is a real business. Publishing its name and flows needs the owner's consent.
- **Already in place:** `helmet`, `x-powered-by` disabled, CORS allow-list, global and webhook
  rate limits, CI with `contents: read` and secrets in GitHub Secrets, 5xx details masked.
- **Added:** `LICENSE` (all rights reserved, source visible for evaluation), `SECURITY.md`
  (private reporting through GitHub), `CONTRIBUTING.md`, team credits in the README,
  `"license": "UNLICENSED"` in every `package.json`, Dependabot (weekly, grouped, to `develop`)
  and a CodeQL workflow.
- **Dependency audit (`npm audit`, 2026-12-08):** 19 → 7 after `npm audit fix` (react-router,
  cross-spawn, terser and the ESLint chain updated without breaking changes). Accepted risks,
  none of them shipped to production:
  - `effect` (high, ReDoS) inside the Prisma CLI, used only to migrate and generate. The only
    "fix" downgrades Prisma 7 to 6. Wait for a Prisma release.
  - `glob` / `minimatch` (moderate) inside `vite-plugin-pwa` → `workbox-build`, used only at
    build time. The only "fix" downgrades the plugin. Wait for an upstream release.
    Dependabot reports when the upstream fixes land.
- **Published (2026-12-08):** contributors and the business owner agreed; publication files
  merged to `main`; repository switched to public. Rulesets `protect-main` and
  `protect-develop` active (pull request + 1 approval with owner bypass for pull requests only,
  required checks, no deletions or force pushes): a direct push to either branch is rejected
  with `GH013`. Secret scanning with push protection, Dependabot alerts and security updates,
  private vulnerability reporting on; issues and pull requests limited to collaborators;
  production secrets only in the `production` environment, deployable from `main` only.

## Phase 2 findings and changes

- Naming rule recorded in `docs/operations/environment.md`: purpose first when providers are
  interchangeable, provider in the name when the value is provider-specific.
- `SUPABASE_*` → `IMAGE_STORAGE_SUPABASE_*` (they configure image storage, not Supabase at large).
- `FAKE_PAYMENTS_PUBLIC_URL` removed: explicit `PAYMENT_GATEWAY=wompi|fake` plus one
  `PUBLIC_API_URL`. Wompi keys alone no longer turn payments on.
- `VITE_API_URL` removed (the frontend always calls `/api`, ADR 0003).
- `APP_VERSION`, falling back to Render's `RENDER_GIT_COMMIT`, so the app does not depend on the
  host's variable name.
- `render.yaml` lists every production variable. `INITIAL_ADMIN_EMAIL` was later removed:
  sign-in uses the username, and the email is optional in the profile.
- Renames apply in Render with the first production release (`docs/operations/deployment.md`, section 7).

## Phase 4–6 changes worth knowing

- **Bug fixes found by the review:** the reports API returned validation errors with code and
  message swapped; order creation allowed 100 units while every other path capped at 99; the
  page could stay unable to scroll after a panel closed under an open dialog.
- **Boundaries enforced:** a local ESLint rule (`apps/backend/eslint-rules/module-boundaries.js`)
  rejects any import of another module's internals; modules talk through their `index.ts`.
  Order rows can only be written by the three orders repositories (existing rule, updated).
- **Shared code:** `shared/money` (cents, rounding, COP format), `shared/meta/graph.client.ts`
  (Meta Graph calls), the image lifecycle in catalog; on the frontend, the order form sections,
  `SidePanel`, `MasterDetailLayout`, `ListSkeleton`, `usePanelParam`, `usePolling`,
  `useInterval`, the scroll lock and the Bogota date helpers.
- **Supply chain:** GitHub Actions pinned to commit SHAs (Dependabot keeps them updated).
- **Performance, accepted:** the Métricas chunk is about 424 KB (≈120 KB gzip) because of the
  chart library. It is already loaded only on that route and only admins open it, so it stays
  as is; the main bundle is about 337 KB.
- **Docs:** broken links in the documentation index fixed.

## Phase 5 changes worth knowing

- **Size and structure:** every component is under 300 lines. Long screens were split into a thin
  view, a hook with the state and calls, pure utils and small components (checkout, Registro en
  bloque, order detail, Editar pedido, customer detail, event detail, Métricas, kitchen card,
  layout).
- **Copy:** all Spanish copy lives in `*.constants.ts` (and `components/ui/ui.messages.ts`,
  `components/layout/layout.messages.ts`); none is left inline. Code comments are in English.
- **Shared pieces instead of copies:** the order history of Clientes and Eventos
  (`OrderHistorySection`), collect and deliver from a card (`useOrderQuickActions`,
  `DeliverOrderDialog`), `SegmentedTabs` and `useTabParam` (Caja, Métricas), `Switch`,
  `PasswordInput`, `StatusPage`, `UserProfileFields`, `getInitials`.
- **Bugs found:** the customer name allowed 120 characters but the API accepts 100; the order
  forms let the browser block the submit before the app's own validation (found by the checkout
  interaction test); an empty delivery fee said "Tarifa inválida" instead of asking for the cost.
- **Wording:** one label per action ("Entregar", "Cobrar"), status filters with the badge names.
- **Tests:** pure rules of every feature, plus a checkout interaction test (counter sale,
  blocked delivery with the section opened, API error, fee focus, free delivery).

## Pre-release changes (after the phases)

Changes made with the client while preparing the first production release:

- **Catalog permission:** the catalog screen and its changes are guarded by `products:manage`
  instead of an Admin-only check, so it can be given to other roles.
- **Store-only products:** `availableOnWhatsApp` hides a product from the bot and the WhatsApp
  cart while the counter keeps selling it; the catalog card says "Tienda y WhatsApp" or
  "Solo en tienda" and can be filtered by channel.
- **Bank transfers verified in Chats:** new permission `transfers:verify` (Cashier, Kitchen, Dev).
  The proof stays in WhatsApp: only its media id is stored and staff open it streamed from Meta
  without caching. A full confirmation releases the order to the kitchen, tells the customer and
  returns the chat to the bot. Unpaid orders get one reminder and expire.
- **Simulated checkout for test orders:** `TEST_PAYMENT_GATEWAY=fake` demos online payment for
  test phones and the Dev role; real orders are refused by that gateway. Production leaves it
  unset, so test orders follow the real transfer flow.
- **Bot:** the delivery fee is announced during the order, not only at the end.
- **PWA and headers:** a real app icon set and manifest; Vercel sends security headers, the CSP
  report-only first and enforced once the live site showed no violations, and caching rules for hashed assets and the service worker.
- **Migrations squashed:** production had no real data, so every migration (push subscriptions
  and fortune notes included) became one `init` (`20261213000000_init`) and the production schema is rebuilt once. Permission grants live in
  the seed and the deploy-time RBAC sync, not in migrations.
- **Metrics by channel:** sales split into Tienda, WhatsApp and each event (WhatsApp orders were
  counted as store sales); gateway payments read "Pago en línea".
- **Client IP behind two proxies:** `TRUST_PROXY_HOPS=4` (Vercel, then the proxies in front of Render; measured in production), so rate limits key
  on each client instead of on Vercel; logs carry `forwardedHops` (never the addresses) to confirm
  it. Login is also limited per username from any IP, the global limit is 300 requests per minute
  for a shop whose devices share one IP, polling pauses in hidden tabs, and the payment webhooks
  have their own limiter.
- **App error screen:** a crashed screen shows "Algo salió mal" with a reload button inside the
  shell; a screen file removed by a new deploy reloads the app once on its own.
- **Landing by permissions:** after sign-in, roles go to the first screen they can open, so a role
  created by the Admin never lands on "no access".
- **Privacy:** `/privacidad` page (Ley 1581 de 2012), reachable by URL and not linked from the
  app for now. The bot can link it from its greeting with `PRIVACY_POLICY_URL`; it is off, to
  keep ordering short.
- **Database checks:** `verify_init.sql` also covers the chat and payment-link triggers, the
  one-open-session and one-active-link indexes, the settings ranges and the default data; a
  duplicated CHECK on `orders.total` was dropped from the init.
- **Production scope:** the bot runs the guided menu only (no `GEMINI_API_KEY`) and WhatsApp
  orders are paid by bank transfer; the Gemini assistant and Wompi are built and shown locally.
- **Staff notifications:** Web Push alerts when a customer sends a transfer proof, to the roles
  that verify transfers (test proofs only to Dev), with no customer data on the lock screen;
  turned on per device from Perfil and off on sign-out.
- **Public menu:** the home page (`/`) is a storefront for customers, fed by the public
  `GET /storefront` (only public fields, its own rate limit, a 60-second cache). Staff sign in at
  `/login`, and the installed app opens there. Its look is the shop's own kiosk (striped awning,
  gingham, a vitrine of paper tags, a fortune cookie whose notes the Admin edits in Settings), and
  its WhatsApp links go to Meta's test number locally and to the shop's own WhatsApp in
  production, attended by hand while the bot runs on the test number.
- **Customer name:** a first order asks who it is for (a WhatsApp profile name can be "." or an
  emoji), offering the profile name as a button; the answer is saved with an audit entry.
- **App icon and forms:** a new icon set with the kiosk identity, and one `FormSelect` for every
  select inside a form.
- **Docs:** roadmap, architecture, deployment checklist and test counts brought up to date.

## Module checklists

### Backend module

- [ ] Layering: routes → controller → service → repository; only `*.repository.ts` touches Prisma
- [ ] One responsibility per file; no business rules in controllers or repositories
- [ ] Names and comments in English; error messages for users in Spanish
- [ ] Validation with Zod at the boundary; errors through `httpErrors` with stable codes
- [ ] No duplicated logic that belongs in `shared/`
- [ ] Tests cover the rules and the failure paths
- [ ] `README.md`: purpose, endpoints, permissions, invariants

### Frontend feature

- [ ] Folder structure: `components/`, `*.api.ts`, `*.hooks.ts`, `*.types.ts`, `*.utils.ts`, `*.constants.ts`
- [ ] Components under ~300 lines; logic in hooks/utils, not in the view
- [ ] Page / panel / dialog chosen by the UI patterns guide; edit forms mirror create forms
- [ ] Skeletons for content with a known shape; shared empty/error states
- [ ] Shared UI components used instead of local copies
- [ ] User copy in Spanish, centralized in constants; inputs at 16px or more
- [ ] Accessible names, focus handling, keyboard use
- [ ] Tests for utils and the main interactions
- [ ] `README.md`: purpose, screens, permissions, data flow

## Progress by module

| Backend module   | Status | Frontend feature | Status |
| ---------------- | ------ | ---------------- | ------ |
| orders           | ✅     | orders           | ✅     |
| bot              | ✅     | pos              | ✅     |
| catalog          | ✅     | chats            | ✅     |
| customers        | ✅     | customers        | ✅     |
| kds              | ✅     | kitchen          | ✅     |
| online-payments  | ✅     | catalog          | ✅     |
| whatsapp         | ✅     | events           | ✅     |
| whatsapp-catalog | ✅     | combos           | ✅     |
| settings         | ✅     | settings         | ✅     |
| events           | ✅     | metrics          | ✅     |
| combos           | ✅     | users            | ✅     |
| users            | ✅     | auth             | ✅     |
| auth             | ✅     | profile          | ✅     |
| reports          | ✅     | dev              | ✅     |
| test-phones      | ✅     | error            | ✅     |
| health           | ✅     |                  |        |
