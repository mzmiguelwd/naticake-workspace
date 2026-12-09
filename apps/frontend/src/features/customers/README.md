# Clientes

Customer directory (`/customers`, `reports:view` in the menu; the API needs `customers:view`).
Master-detail with the selected customer in the URL (`?id=`).

## Screens

- List: search by phone or name, `CustomerCard`, pagination, `CustomerListSkeleton`.
- `CustomerDetailPanel`: profile, stats (orders, spent, pending balance when allowed) and order
  history; each order opens `OrderDetailPanel`. `EditCustomerDialog` edits name and phone.

## Data

`GET /api/customers?search=`, `GET /api/customers/:phone`, `PATCH /api/customers/:phone`.

## Rules worth knowing

- Totals appear only with `orders:view_financials`.
- Changing a phone checks it is free in both live and test data.
