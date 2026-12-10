# Métricas

Sales analytics (`/metrics`, `reports:view`).

## Screens

`MetricsView` with presets (today, week, month, custom range in Bogota days) and
`MetricsPeriodPicker`. `SalesTab` composes `components/sales/`: `SalesKpis`, the trend
(`SalesSeriesChart`), products, combos, channels and events, payment methods, categories and
discount reasons, each in a `MetricSection` card. The tab bar is the shared `SegmentedTabs`.

Spanish copy in `metrics.constants.ts`; period steps, shares and sorting in `metrics.utils.ts`,
tested in `__tests__/`.

## Data

`GET /api/reports/sales|retention|preparation-times?from=&to=`. Invalid ranges come back per field.

## Notes

The chart library makes this the largest chunk of the app; it is loaded only on this route.
