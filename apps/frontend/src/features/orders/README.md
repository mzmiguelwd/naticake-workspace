# Pedidos

Order history for the admin (`/orders`, `reports:view`) and the order building blocks other
features reuse.

## Screens and components

- `components/orders-list/`: `OrdersListTab` with `OrderFilters` (status, delivery, day, search,
  quick views), pagination and `OrderCard`; filter state in `useOrdersListFilters`.
- `components/order-detail/`: `OrderDetailPanel` (`SidePanel`, `?order=` in the URL) built from
  `OrderCustomerCard`, `OrderItemsCard`, `OrderPaymentsList` and `OrderDetailTimeline`; dialogs
  and API calls in `useOrderDetailActions`. Used by Pedidos, Caja, Clientes and Eventos.
- `components/edit-order/`: `EditOrderDialog`, its state in `useEditOrderForm` and the checkout
  sections in `EditOrderSections`.
- Shared dialogs: `CancelOrderDialog`, `RecordPaymentDialog`, `DeliverOrderDialog`. Collect and
  deliver from a card: `useOrderQuickActions`, `OrderCardActions`, `OrderQuickActionDialogs`.
- `order-form/`: the order form sections shared by the Caja checkout and Editar pedido
  (`OrderFormSection`, `OrderCustomerFields`, `OrderDeliveryFields`, `OrderScheduleFields`,
  `OrderEventField`, `ManualDiscountsEditor`), their validation and summaries.
- Spanish copy lives in `orders.constants.ts`, `order-form/order-form.constants.ts` and each
  folder's `*.constants.ts`. Pure rules (`orders.utils.ts`, `*.utils.ts`) have tests in
  `__tests__/`.

## Data

`orders.api.ts`: list, detail, create, update (`PATCH`), transitions, cancel, payments, notices.

## Rules worth knowing

- Editing mirrors creating: same sections, order and components as the checkout. Combos cannot
  change after creation; their discount appears as one editable line.
- A new total below what was paid requires confirming a refund and its method.
- Money is hidden without `orders:view_financials`.
