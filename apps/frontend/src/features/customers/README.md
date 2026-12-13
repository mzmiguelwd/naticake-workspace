# Clientes

Customer directory (`/customers`, `reports:view` in the menu; the API needs `customers:view`).
Master-detail with the selected customer in the URL (`?id=`).

## Screens

- List: search by phone or name, `CustomerCard`, pagination, `CustomerListSkeleton`.
- `components/customer-detail/`: `CustomerDetailPanel` built from `CustomerProfileCard`,
  `CustomerMetrics` (orders, spent, pending balance when allowed) and `CustomerOrderHistory`
  (filters, collect and deliver from each card); each order opens `OrderDetailPanel`.
  `EditCustomerDialog` edits name and phone (`useCustomerEdit`).
- Spanish copy in `customers.constants.ts`; phone parsing, validation and the update payload in
  `customers.utils.ts`, tested in `__tests__/`.

## Data

`GET /api/customers?search=`, `GET /api/customers/:phone`, `PATCH /api/customers/:phone`.

## Rules worth knowing

- Totals appear only with `orders:view_financials`.
- Changing a phone checks it is free in both live and test data.
- A name is at most 100 characters, as the API allows.
