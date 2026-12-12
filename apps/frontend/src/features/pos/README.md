# Caja (POS)

The counter's main screen (`/pos`, `orders:create`). Up to four tabs, kept in the URL (`?tab=`):

- **Mostrador** (`components/checkout`): menu grid, cart and `OrderCheckoutPanel`, the checkout. Its
  sections (cliente, entrega, programación, evento, descuentos) come from
  `features/orders/order-form`, shared with Editar pedido; combos (`CheckoutDiscount`) and the
  payment (`CheckoutPayment`) are checkout-only.
- **Manual** (`components/bulk-entry`): records past sales in bulk (one product row per item, a
  date in the past), for days the app was not used.
- **Pedidos del día** (`components/today-orders`): the cashier's operational view. Each card shows
  the next action for its state (Iniciar preparación, Marcar como listo, Avisar que salió / está
  listo, Marcar entregado, Cobrar). The detail opens in `OrderDetailPanel` (`?order=`).
- **Por verificar** (`features/transfer-payments`), only with `payments:confirm`: bank transfer
  proofs sent by WhatsApp customers. The list is polled from `PosView`, so the tab badge counts
  them from any tab.

## Data

`POST /api/orders` (create), `GET /api/menu`, `GET /api/orders` (today), transitions, payments and
`POST /api/order-notices/:id` (WhatsApp notice) through `features/orders/orders.api.ts`.

## Rules worth knowing

- Money and discounts are recalculated by the API; the screen only previews them.
- Delivery forces "Por preparar"; a past date forces "Entregado".
- WhatsApp orders show a delay warning when the customer was not told within 5 minutes.
