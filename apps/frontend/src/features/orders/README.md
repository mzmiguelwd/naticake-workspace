# Pedidos

Order history for the admin (`/orders`, `reports:view`) and the order building blocks other
features reuse.

## Screens and components

- `OrdersListTab`: filters (state, payment, delivery, dates, search), pagination, `OrderCard`.
- `OrderDetailPanel` (`SidePanel`, `?order=` in the URL): customer, products, money, payments and
  the timeline (`OrderDetailTimeline`). Used by Pedidos, Caja, Clientes and Eventos.
- Dialogs over the panel: `EditOrderDialog`, `CancelOrderDialog`, `RecordPaymentDialog`.
- `order-form/`: the order form sections shared by the Caja checkout and Editar pedido
  (`OrderFormSection`, `OrderCustomerFields`, `OrderDeliveryFields`, `OrderScheduleFields`,
  `OrderEventField`, `ManualDiscountsEditor`), their validation and summaries.

## Data

`orders.api.ts`: list, detail, create, update (`PATCH`), transitions, cancel, payments, notices.

## Rules worth knowing

- Editing mirrors creating: same sections, order and components as the checkout. Combos cannot
  change after creation; their discount appears as one editable line.
- A new total below what was paid requires confirming a refund and its method.
- Money is hidden without `orders:view_financials`.
