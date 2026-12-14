# UI Patterns

- **Status:** Accepted (audit phase 3, 2026-12-08). Applied in phase 5 (2026-12-09).

How the web app chooses containers, loading indicators and feedback, so every screen behaves
the same way. Mobile first: staff use phones and tablets at the counter and in the kitchen.

## 1. Containers: page, panel or dialog

| Container               | Use it when                                                                                                      | Behavior                                                                                                                                                                          | Today                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **Page**                | A primary task with its own URL, reachable from navigation                                                       | Full view, `PageHeader`, browser back works                                                                                                                                       | Caja, Cocina, Chats, Clientes, Catálogo, Eventos, Métricas            |
| **Master-detail panel** | Browse a list and work on one item **without losing the list**, for a while (read, act several times, come back) | Desktop: list and panel side by side, panel sticky. Mobile: the panel replaces the list, with a back button. The selected id lives in the URL (`?id=`) so reload and back keep it | Clientes (`CustomerDetailPanel`)                                      |
| **Dialog**              | A **short, focused task** that ends in done or cancel: a form of a few fields, a payment, a quick look           | Modal over the current screen, title + close, `Esc`/backdrop closes; full width on phones                                                                                         | Formularios de catálogo, combos, eventos y usuarios; cobrar; checkout |
| **Confirm dialog**      | Confirming something destructive or irreversible                                                                 | `ConfirmDialog`: states the consequence, the destructive button says what it does ("Anular pedido")                                                                               | Eliminar, anular                                                      |

Rules:

1. **Never stack dialogs.** A panel may open a dialog; a dialog never opens another dialog
   (a confirmation inside a dialog replaces its content or uses inline confirmation).
2. **Long content is not a dialog.** If it scrolls more than about one screen, has tabs or its own
   history, it is a panel or a page.
3. **Work that the user returns to is not a dialog** (a conversation, a customer's history).
4. **The URL reflects what is open** for pages and panels (deep links, reload, back button);
   dialogs do not change the URL.

## 2. Loading

| Indicator           | Use it for                                                      | Component                                           |
| ------------------- | --------------------------------------------------------------- | --------------------------------------------------- |
| **Skeleton**        | First load of content with a known shape (cards, lists, detail) | One `*Skeleton` per list/detail layout, matching it |
| **Button spinner**  | An action in progress                                           | `Button isLoading loadingText="…ando…"`             |
| **Generic loading** | Rare fallbacks only (development tools)                         | `LoadingState`                                      |

- Refreshes and polling never show a skeleton again: keep the current data and update in place.
- A skeleton has the same structure and size as the content, so nothing jumps when it arrives.

## 3. Feedback and states

| Situation                                     | Pattern                                                       | Component       |
| --------------------------------------------- | ------------------------------------------------------------- | --------------- |
| An action succeeded                           | Toast, short, with the order or item number                   | `toast.success` |
| An action failed                              | Toast with the backend's Spanish message (it says what to do) | `toast.error`   |
| A problem that stays relevant in this context | Inline alert near the cause                                   | `InlineAlert`   |
| The whole view failed to load                 | Error state with retry                                        | `ErrorState`    |
| Someone else changed the data                 | Conflict state with refresh                                   | `ConflictState` |
| Nothing to show                               | Empty state that says what will appear and how                | `EmptyState`    |

## 4. Copy and inputs

- User-facing text in Spanish, in the feature's `*.constants.ts` ([ADR 0001](../decisions/0001-language-policy.md)).
- Buttons say the action, with the same words everywhere ("Iniciar preparación", "Marcar como
  listo", "Marcar entregado", "Cobrar").
- Inputs, selects and textareas use **16px or more** on phones (`text-base`, optionally
  `lg:text-sm`): smaller text makes iOS zoom in on focus.

## 5. Forms

- **Editing mirrors creating.** An edit form shows the same fields, in the same order, with the
  same labels and the same components as the form that created the item (edit order = Caja
  checkout; edit product = new product; and so on). Users find what they want to change where
  they entered it. Fields that cannot change are shown read-only in their usual place, not
  hidden.
- One component per form, used for both modes (`mode: 'create' | 'edit'`), so the two cannot
  drift apart.
- Validation messages next to the field, in Spanish; the submit button stays enabled and shows
  what is missing instead of failing silently.

## 6. Shared building blocks

UI (`src/components/ui`): `Button`, `Dialog`, `SidePanel`, `ConfirmDialog`, `ImagePreviewDialog`,
`FilterPills`, `FilterSelect`, `FormField`, `FormSelect` (the select of every form, same chevron as `FilterSelect`), `InlineAlert`, `PageHeader`, `Pagination`,
`SearchInput`, `Toaster`, and the states (`ListSkeleton`, `EmptyState`, `ErrorState`,
`ConflictState`, `SuccessState`; `LoadingState` only for development tools).

Layout (`src/components/layout`): `AppLayout`, `MasterDetailLayout`.

Hooks and helpers: `usePanelParam` (open panel or selection in the URL), `usePolling`,
`useInterval`, `useRequest`; `lockBodyScroll` (counted, for every overlay);
`utils/date.ts` (`BOGOTA_TIME_ZONE`, `bogotaDateKey`, `formatBogotaTime`); `utils/currency.ts`.

Order badges live in `features/orders/components/OrderBadges.tsx`. An `Avatar` component is still
pending (initials circles are drawn inline in chats, users and customers).

## 7. Screen decisions

| Screen                                                                                                       | Today                                                          | Proposed                                                                                                      | Why                                                                                |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Chats → conversation                                                                                         | Full-screen view replacing the list                            | **Master-detail panel** (like Clientes)                                                                       | Work the user stays in; on desktop the list of waiting chats stays visible         |
| Order detail (Pedidos, Caja, Clientes)                                                                       | Large dialog that opens other dialogs (editar, anular, cobrar) | **Panel** (side sheet on desktop, full screen on phone); editar/anular/cobrar stay dialogs                    | Long content with several actions; removes stacked dialogs                         |
| Edit order                                                                                                   | Dialog (667 lines)                                             | Dialog with the **same fields, order and components as the Caja checkout** (section 5), split into components | Focused task; familiar layout; the size is a code problem, not a container problem |
| Checkout, cobrar, formularios de catálogo/combos/eventos/usuarios                                            | Dialog                                                         | Keep                                                                                                          | Short and focused                                                                  |
| Event detail                                                                                                 | Page                                                           | Keep                                                                                                          | Own URL, long content                                                              |
| Cancelar pedido por número (Caja)                                                                            | Inline panel                                                   | Keep                                                                                                          | Part of the "Pedidos del día" flow                                                 |
| Lists without skeleton (Catálogo, Combos, Eventos, Usuarios, Pedidos, Pedidos del día, Chats, Configuración) | `LoadingState`                                                 | One skeleton per layout                                                                                       | Section 2                                                                          |
