# Eventos y ferias

Fairs and events where the shop sells (`/events`, `events:manage`).

## Screens

- `EventsView`: `EventFiltersBar`, `EventCard`s, `EventFormDialog` (with `EventImageField`),
  `DeleteEventDialog`.
- `EventDetailView` (`/events/:id`, a page, loaded by `useEventDetail`): the event,
  `EventSummaryCards` and its orders in the shared `OrderHistorySection` (each opens
  `OrderDetailPanel`).
- `EventPhoto`, `EventStatusBadge` and `EventSchedule` are shared by the card and the detail.
- Spanish copy and the API limits in `events.constants.ts`; filtering, dates, validation and the
  payload in `events.utils.ts`, tested in `__tests__/`.

## Data

`/api/events` (list, detail, create, update, status, delete). The checkout offers active events.
