# Métricas

Sales analytics (`/metrics`, `reports:view`).

## Screens

`MetricsView` with presets (today, week, month, custom range in Bogota days) and
`MetricsPeriodPicker`. `SalesTab` composes `components/sales/`: `SalesKpis`, the trend
(`SalesSeriesChart`), products, combos, channels and events, payment methods, categories and
discount reasons, each in a `MetricSection` card. The tab bar is the shared `SegmentedTabs`: one
tab ("Ventas") for now, with room for more reports.

Spanish copy in `metrics.constants.ts`; period steps, shares and sorting in `metrics.utils.ts`,
tested in `__tests__/`.

## Data

`GET /api/reports/sales?from=&to=&groupBy=`. Invalid ranges come back per field. The retention
and preparation-time reports exist in the API but are not shown yet.

- Every number is scoped like the rest of the app: the Dev role sees only test orders, everyone
  else only real ones. Cancelled orders never count.
- Periods are Bogota days, and the trend buckets orders by their Bogota date (the SQL converts the
  stored UTC time first). The chart draws days, weeks or months without sales at zero
  (`fillSeriesGaps`).
- Products sold can be sorted by units or by revenue; the value being sorted by is shown in bold.
  With equal prices both orders are the same, which is expected.

## Notes

The chart library makes this the largest chunk of the app; it is loaded only on this route.
