# Cocina (KDS)

Kitchen display (`/kitchen`, `kds:view`). Shows today's orders (pending, in preparation and ready,
until delivered) and, collapsed, the upcoming days (`splitByDay`).

## Screens

`KitchenView`: filter pills, three columns and the upcoming days. Each order is a
`components/order-card/KitchenOrderCard` built from `KitchenCardHeader` (number, event, time
badge), `KitchenOrderItems` (a checklist while in preparation) and `KitchenCardActions` (next
step, step back, WhatsApp notice). The card tone comes from `kitchenCardTone` in `kitchen.utils.ts`;
Spanish copy is in `kitchen.constants.ts`.

## Data

- `GET /api/kds/queue` on load, then live updates over SSE: `POST /api/kds/stream-ticket` gives a
  30-second single-use ticket for `GET /api/kds/stream?ticket=…` (EventSource cannot send headers).
- Reconnects with exponential backoff (1 s … 30 s) and polls as a fallback while the stream is down.
- Actions: transitions (`POST /api/orders/:id/transition`), delivery and the WhatsApp notice
  (`POST /api/order-notices/:id`).

## Rules worth knowing

- No money and no customer phone ever reach this screen (the API strips them).
- Live and test data never mix: the stream is scoped like every request.
- WhatsApp orders appear only once paid.
