import type { Prisma } from '../../generated/prisma/client.js';

type RawQueryExecutor = Pick<Prisma.TransactionClient, '$queryRaw'>;

export interface SalesSummaryRow {
  ordersCount: number;
  cancelledCount: number;
  grossSubtotal: string;
  totalDiscount: string;
  netSales: string;
  deliveryFees: string;
  totalRevenue: string;
  totalPaid: string;
  pendingBalance: string;
  avgTicket: string;
}

export interface PaymentMethodSalesRow {
  method: string;
  paymentsCount: number;
  totalAmount: string;
}

export interface ComboSalesRow {
  comboId: string | null;
  comboName: string;
  unitsSold: number;
  totalDiscount: string;
}

/** One sales channel: the counter, WhatsApp, or one event (events are always counter sales). */
export interface ChannelSalesRow {
  source: 'POS' | 'WHATSAPP';
  eventId: string | null;
  eventName: string | null;
  ordersCount: number;
  totalRevenue: string;
  totalPaid: string;
  pendingBalance: string;
}

export interface SalesSeriesRow {
  bucket: string;
  ordersCount: number;
  netSales: string;
  deliveryFees: string;
  totalRevenue: string;
}

export interface TopProductRow {
  productId: string;
  productName: string;
  categoryName: string;
  unitsSold: number;
  grossAmount: string;
}

export interface CategorySalesRow {
  categoryId: number;
  categoryName: string;
  unitsSold: number;
  grossAmount: string;
}

export interface RetentionSummaryRow {
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
}

export interface TopCustomerRow {
  phone: string;
  name: string | null;
  ordersCount: number;
  totalSpent: string;
  lastOrderAt: Date;
}

export interface PrepTimesSummaryRow {
  sampleSize: number;
  avgMinutes: number | null;
  p50Minutes: number | null;
  p90Minutes: number | null;
  p95Minutes: number | null;
  withinEstimateCount: number;
}

export async function getSalesSummaryRaw(
  executor: RawQueryExecutor,
  isTest: boolean,
  from: Date,
  to: Date,
): Promise<SalesSummaryRow> {
  const rows = await executor.$queryRaw<SalesSummaryRow[]>`
    WITH period_orders AS (
      SELECT
        o."id",
        o."status"::text AS status,
        o."isBulkEntry",
        o."subtotal",
        COALESCE(o."discount", 0) AS discount,
        COALESCE(o."deliveryFee", 0) AS delivery_fee,
        o."total",
        COALESCE(SUM(p."amount") FILTER (WHERE p."status"::text = 'CONFIRMED'), 0) AS paid_amount
      FROM "orders" o
      LEFT JOIN "payments" p ON p."orderId" = o."id"
      WHERE o."isTest" = ${isTest}
        AND o."createdAt" >= ${from}
        AND o."createdAt" <= ${to}
      GROUP BY o."id"
    )
    SELECT
      COUNT(*) FILTER (WHERE status <> 'CANCELLED')::int AS "ordersCount",
      COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS "cancelledCount",
      COALESCE(SUM(subtotal) FILTER (WHERE status <> 'CANCELLED'), 0)::text AS "grossSubtotal",
      COALESCE(SUM(discount) FILTER (WHERE status <> 'CANCELLED'), 0)::text AS "totalDiscount",
      COALESCE(SUM(total - delivery_fee) FILTER (WHERE status <> 'CANCELLED'), 0)::text AS "netSales",
      COALESCE(SUM(delivery_fee) FILTER (WHERE status <> 'CANCELLED'), 0)::text AS "deliveryFees",
      COALESCE(SUM(total) FILTER (WHERE status <> 'CANCELLED'), 0)::text AS "totalRevenue",
      COALESCE(SUM(paid_amount) FILTER (WHERE status <> 'CANCELLED'), 0)::text AS "totalPaid",
      COALESCE(
        SUM(GREATEST(0, total - paid_amount)) FILTER (WHERE status <> 'CANCELLED'),
        0
      )::text AS "pendingBalance",
      COALESCE(
        AVG(total - delivery_fee) FILTER (WHERE status <> 'CANCELLED' AND NOT "isBulkEntry"),
        0
      )::numeric(12, 2)::text AS "avgTicket"
    FROM period_orders
  `;
  return (
    rows[0] ?? {
      ordersCount: 0,
      cancelledCount: 0,
      grossSubtotal: '0',
      totalDiscount: '0',
      netSales: '0',
      deliveryFees: '0',
      totalRevenue: '0',
      totalPaid: '0',
      pendingBalance: '0',
      avgTicket: '0',
    }
  );
}

export async function getSalesSeriesRaw(
  executor: RawQueryExecutor,
  isTest: boolean,
  from: Date,
  to: Date,
  groupBy: 'day' | 'week' | 'month',
): Promise<SalesSeriesRow[]> {
  return executor.$queryRaw<SalesSeriesRow[]>`
    SELECT
      -- "createdAt" is a UTC timestamp without time zone: read it as UTC first, then convert
      -- it to Bogota. A single AT TIME ZONE would treat it as Bogota time and move every
      -- order made after 7 p.m. to the next day.
      TO_CHAR(
        DATE_TRUNC(${groupBy}, ("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'America/Bogota'),
        'YYYY-MM-DD'
      ) AS "bucket",
      COUNT(*)::int AS "ordersCount",
      COALESCE(SUM("total" - COALESCE("deliveryFee", 0)), 0)::text AS "netSales",
      COALESCE(SUM(COALESCE("deliveryFee", 0)), 0)::text AS "deliveryFees",
      COALESCE(SUM("total"), 0)::text AS "totalRevenue"
    FROM "orders"
    WHERE "isTest" = ${isTest}
      AND "status"::text <> 'CANCELLED'
      AND "createdAt" >= ${from}
      AND "createdAt" <= ${to}
    GROUP BY 1
    ORDER BY 1 ASC
  `;
}

export async function getTopProductsRaw(
  executor: RawQueryExecutor,
  isTest: boolean,
  from: Date,
  to: Date,
  limit = 10,
): Promise<TopProductRow[]> {
  return executor.$queryRaw<TopProductRow[]>`
    SELECT
      p."id" AS "productId",
      p."name" AS "productName",
      c."name" AS "categoryName",
      COALESCE(SUM(oi."quantity"), 0)::int AS "unitsSold",
      COALESCE(SUM(oi."lineTotal"), 0)::text AS "grossAmount"
    FROM "order_items" oi
    INNER JOIN "orders" o ON o."id" = oi."orderId"
    INNER JOIN "products" p ON p."id" = oi."productId"
    INNER JOIN "categories" c ON c."id" = p."categoryId"
    WHERE o."isTest" = ${isTest}
      AND o."status"::text <> 'CANCELLED'
      AND o."createdAt" >= ${from}
      AND o."createdAt" <= ${to}
    GROUP BY p."id", p."name", c."name"
    ORDER BY "unitsSold" DESC, SUM(oi."lineTotal") DESC
    LIMIT ${limit}
  `;
}

export async function getSalesByCategoryRaw(
  executor: RawQueryExecutor,
  isTest: boolean,
  from: Date,
  to: Date,
): Promise<CategorySalesRow[]> {
  return executor.$queryRaw<CategorySalesRow[]>`
    SELECT
      c."id" AS "categoryId",
      c."name" AS "categoryName",
      COALESCE(SUM(oi."quantity"), 0)::int AS "unitsSold",
      COALESCE(SUM(oi."lineTotal"), 0)::text AS "grossAmount"
    FROM "order_items" oi
    INNER JOIN "orders" o ON o."id" = oi."orderId"
    INNER JOIN "products" p ON p."id" = oi."productId"
    INNER JOIN "categories" c ON c."id" = p."categoryId"
    WHERE o."isTest" = ${isTest}
      AND o."status"::text <> 'CANCELLED'
      AND o."createdAt" >= ${from}
      AND o."createdAt" <= ${to}
    GROUP BY c."id", c."name"
    ORDER BY "unitsSold" DESC
  `;
}

export async function getRetentionSummaryRaw(
  executor: RawQueryExecutor,
  isTest: boolean,
  from: Date,
  to: Date,
): Promise<RetentionSummaryRow> {
  const rows = await executor.$queryRaw<RetentionSummaryRow[]>`
    WITH active_customers AS (
      SELECT DISTINCT o."customerPhone" AS phone
      FROM "orders" o
      WHERE o."isTest" = ${isTest}
        AND o."status"::text <> 'CANCELLED'
        AND o."customerPhone" IS NOT NULL
        AND o."createdAt" >= ${from}
        AND o."createdAt" <= ${to}
    )
    SELECT
      COUNT(*)::int AS "totalCustomers",
      COUNT(*) FILTER (
        WHERE c."firstOrderAt" >= ${from} AND c."firstOrderAt" <= ${to}
      )::int AS "newCustomers",
      COUNT(*) FILTER (
        WHERE c."firstOrderAt" < ${from}
      )::int AS "returningCustomers"
    FROM active_customers ac
    INNER JOIN "customers" c ON c."phone" = ac.phone
    WHERE c."isTest" = ${isTest}
  `;
  return rows[0] ?? { totalCustomers: 0, newCustomers: 0, returningCustomers: 0 };
}

export async function getTopCustomersRaw(
  executor: RawQueryExecutor,
  isTest: boolean,
  from: Date,
  to: Date,
  limit = 10,
): Promise<TopCustomerRow[]> {
  return executor.$queryRaw<TopCustomerRow[]>`
    SELECT
      c."phone" AS "phone",
      c."name" AS "name",
      COUNT(o."id")::int AS "ordersCount",
      COALESCE(SUM(o."total"), 0)::text AS "totalSpent",
      MAX(o."createdAt") AS "lastOrderAt"
    FROM "orders" o
    INNER JOIN "customers" c ON c."phone" = o."customerPhone"
    WHERE o."isTest" = ${isTest}
      AND c."isTest" = ${isTest}
      AND o."status"::text <> 'CANCELLED'
      AND o."createdAt" >= ${from}
      AND o."createdAt" <= ${to}
    GROUP BY c."phone", c."name"
    ORDER BY "ordersCount" DESC, SUM(o."total") DESC
    LIMIT ${limit}
  `;
}

export async function getPreparationTimesRaw(
  executor: RawQueryExecutor,
  isTest: boolean,
  from: Date,
  to: Date,
): Promise<PrepTimesSummaryRow> {
  const rows = await executor.$queryRaw<PrepTimesSummaryRow[]>`
    WITH durations AS (
      SELECT
        o."id",
        EXTRACT(EPOCH FROM (o."readyAt" - o."preparationStartedAt")) / 60.0 AS prep_minutes,
        COALESCE(MAX(p."prepTimeMinutes"), 0) AS max_est_minutes
      FROM "orders" o
      LEFT JOIN "order_items" oi ON oi."orderId" = o."id"
      LEFT JOIN "products" p ON p."id" = oi."productId"
      WHERE o."isTest" = ${isTest}
        AND o."isBulkEntry" = false
        AND o."status"::text <> 'CANCELLED'
        AND o."preparationStartedAt" IS NOT NULL
        AND o."readyAt" IS NOT NULL
        AND o."readyAt" >= o."preparationStartedAt"
        AND o."createdAt" >= ${from}
        AND o."createdAt" <= ${to}
      GROUP BY o."id", o."readyAt", o."preparationStartedAt"
    )
    SELECT
      COUNT(*)::int AS "sampleSize",
      ROUND(AVG(prep_minutes)::numeric, 1)::float8 AS "avgMinutes",
      ROUND((PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY prep_minutes))::numeric, 1)::float8 AS "p50Minutes",
      ROUND((PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY prep_minutes))::numeric, 1)::float8 AS "p90Minutes",
      ROUND((PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY prep_minutes))::numeric, 1)::float8 AS "p95Minutes",
      COUNT(*) FILTER (
        WHERE max_est_minutes > 0 AND prep_minutes <= max_est_minutes
      )::int AS "withinEstimateCount"
    FROM durations
  `;
  return (
    rows[0] ?? {
      sampleSize: 0,
      avgMinutes: null,
      p50Minutes: null,
      p90Minutes: null,
      p95Minutes: null,
      withinEstimateCount: 0,
    }
  );
}

export async function getSalesByPaymentMethodRaw(
  executor: RawQueryExecutor,
  isTest: boolean,
  from: Date,
  to: Date,
): Promise<PaymentMethodSalesRow[]> {
  return executor.$queryRaw<PaymentMethodSalesRow[]>`
    SELECT
      p."method"::text AS "method",
      COUNT(p."id")::int AS "paymentsCount",
      COALESCE(SUM(p."amount"), 0)::text AS "totalAmount"
    FROM "payments" p
    INNER JOIN "orders" o ON o."id" = p."orderId"
    WHERE o."isTest" = ${isTest}
      AND o."status"::text <> 'CANCELLED'
      AND p."status"::text = 'CONFIRMED'
      AND o."createdAt" >= ${from}
      AND o."createdAt" <= ${to}
    GROUP BY p."method"
    ORDER BY SUM(p."amount") DESC
  `;
}

export async function getSalesByComboRaw(
  executor: RawQueryExecutor,
  isTest: boolean,
  from: Date,
  to: Date,
): Promise<ComboSalesRow[]> {
  return executor.$queryRaw<ComboSalesRow[]>`
    SELECT
      oc."comboId" AS "comboId",
      oc."comboName" AS "comboName",
      COALESCE(SUM(oc."quantity"), 0)::int AS "unitsSold",
      COALESCE(SUM(oc."totalDiscount"), 0)::text AS "totalDiscount"
    FROM "order_combos" oc
    INNER JOIN "orders" o ON o."id" = oc."orderId"
    WHERE o."isTest" = ${isTest}
      AND o."status"::text <> 'CANCELLED'
      AND o."createdAt" >= ${from}
      AND o."createdAt" <= ${to}
    GROUP BY oc."comboId", oc."comboName"
    ORDER BY "unitsSold" DESC, SUM(oc."totalDiscount") DESC
  `;
}

export async function getSalesByChannelRaw(
  executor: RawQueryExecutor,
  isTest: boolean,
  from: Date,
  to: Date,
): Promise<ChannelSalesRow[]> {
  return executor.$queryRaw<ChannelSalesRow[]>`
    WITH period_orders AS (
      SELECT
        o."id",
        o."source",
        o."eventId",
        o."total",
        COALESCE(SUM(p."amount") FILTER (WHERE p."status"::text = 'CONFIRMED'), 0) AS paid_amount
      FROM "orders" o
      LEFT JOIN "payments" p ON p."orderId" = o."id"
      WHERE o."isTest" = ${isTest}
        AND o."status"::text <> 'CANCELLED'
        AND o."createdAt" >= ${from}
        AND o."createdAt" <= ${to}
      GROUP BY o."id"
    )
    SELECT
      po."source"::text AS "source",
      po."eventId" AS "eventId",
      e."name" AS "eventName",
      COUNT(po."id")::int AS "ordersCount",
      COALESCE(SUM(po."total"), 0)::text AS "totalRevenue",
      COALESCE(SUM(po.paid_amount), 0)::text AS "totalPaid",
      COALESCE(SUM(GREATEST(0, po."total" - po.paid_amount)), 0)::text AS "pendingBalance"
    FROM period_orders po
    LEFT JOIN "events" e ON e."id" = po."eventId"
    GROUP BY po."source", po."eventId", e."name"
    ORDER BY SUM(po."total") DESC
  `;
}

export interface DiscountReasonSalesRow {
  reason: string;
  ordersCount: number;
  totalDiscount: string;
}

export async function getSalesByDiscountReasonRaw(
  executor: RawQueryExecutor,
  isTest: boolean,
  from: Date,
  to: Date,
): Promise<DiscountReasonSalesRow[]> {
  return executor.$queryRaw<DiscountReasonSalesRow[]>`
    WITH combined AS (
      SELECT
        COALESCE(NULLIF(TRIM(od."reason"), ''), 'Sin motivo') AS "reason",
        od."orderId" AS "orderId",
        od."amount" AS "amount"
      FROM "order_discounts" od
      INNER JOIN "orders" o ON o."id" = od."orderId"
      WHERE o."isTest" = ${isTest}
        AND o."status"::text <> 'CANCELLED'
        AND o."createdAt" >= ${from}
        AND o."createdAt" <= ${to}

      UNION ALL

      SELECT
        COALESCE(NULLIF(TRIM(o."discountReason"), ''), 'Sin motivo') AS "reason",
        o."id" AS "orderId",
        o."discount" AS "amount"
      FROM "orders" o
      WHERE o."isTest" = ${isTest}
        AND o."status"::text <> 'CANCELLED'
        AND COALESCE(o."discount", 0) > 0
        AND o."createdAt" >= ${from}
        AND o."createdAt" <= ${to}
        AND NOT EXISTS (
          SELECT 1 FROM "order_discounts" od WHERE od."orderId" = o."id"
        )
    )
    SELECT
      "reason",
      COUNT(DISTINCT "orderId")::int AS "ordersCount",
      COALESCE(SUM("amount"), 0)::text AS "totalDiscount"
    FROM combined
    GROUP BY "reason"
    ORDER BY SUM("amount") DESC
  `;
}
