# Reports Module

Provides business analytics endpoints for sales, customer retention, and kitchen preparation times, grouped in `America/Bogota` local time and strictly isolated by `DataScope`.

## Endpoints

All routes require authentication and `reports:view`.

- `GET /api/reports/sales?from=YYYY-MM-DD&to=YYYY-MM-DD&groupBy=day|week|month`: Returns sales summary (`ordersCount`, `grossSubtotal`, `netSales`, `deliveryFees`, `totalRevenue`, `avgTicket`), time series grouped in `America/Bogota`, top 10 products by units sold, and sales breakdown by category.
- `GET /api/reports/retention?from=YYYY-MM-DD&to=YYYY-MM-DD`: Returns active, new, and returning customer counts, `retentionRate`, and top 10 customers in the period.
- `GET /api/reports/preparation-times?from=YYYY-MM-DD&to=YYYY-MM-DD`: Returns preparation duration statistics (`sampleSize`, `avgMinutes`, `p50Minutes`, `p90Minutes`, `p95Minutes`, `withinEstimateCount`, `onTimeRate`) measured from `preparationStartedAt` to `readyAt`.

## Invariants

- All queries exclude `CANCELLED` orders and are strictly scoped to the caller's `DataScope` (`isTest`).
- Date ranges are interpreted as `America/Bogota` (`-05:00`) day boundaries and capped at 366 days. An invalid query answers `422 VALIDATION_ERROR` with the problem per field in `details`, like every other module.
- Customer phone numbers in `/reports/retention` are masked unless the caller also holds `customers:view` (or is `ADMIN`).
- Raw SQL aggregations live exclusively in `src/shared/db/raw/reports.queries.ts` and are accessed through `reports.repository.ts`.
