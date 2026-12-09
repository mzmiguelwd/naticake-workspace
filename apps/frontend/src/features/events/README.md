# Eventos y ferias

Fairs and events where the shop sells (`/events`, `events:manage`).

## Screens

- `EventsView`: filters, `EventCard`s, `EventFormDialog`, `DeleteEventDialog`.
- `EventDetailView` (`/events/:id`, a page): the event and its orders (each opens
  `OrderDetailPanel`).

## Data

`/api/events` (list, detail, create, update, status, delete). The checkout offers active events.
