# Métricas

Sales analytics (`/metrics`, `reports:view`).

## Screens

`MetricsView` with presets (today, week, month, custom range in Bogota days), KPI cards
(`MetricKpiCard`), the sales chart (`SalesSeriesChart`) and `MetricsSkeleton`.

## Data

`GET /api/reports/sales|retention|preparation-times?from=&to=`. Invalid ranges come back per field.

## Notes

The chart library makes this the largest chunk of the app; it is loaded only on this route.
