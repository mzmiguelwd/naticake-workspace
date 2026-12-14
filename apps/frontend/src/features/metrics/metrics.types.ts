import type { OrderSource } from '../orders/orders.types';

export type SalesGroupBy = 'day' | 'week' | 'month';
export type MetricsPreset = 'day' | 'week' | 'month' | 'custom';
export type MetricsTab = 'sales' | 'retention' | 'prep';

export interface DateRange {
  from: string;
  to: string;
}

export interface SalesSummary {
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

export interface SalesSeriesPoint {
  bucket: string;
  ordersCount: number;
  netSales: string;
  deliveryFees: string;
  totalRevenue: string;
}

export interface TopProductMetric {
  productId: string;
  productName: string;
  categoryName: string;
  unitsSold: number;
  grossAmount: string;
}

export interface CategorySalesMetric {
  categoryId: number;
  categoryName: string;
  unitsSold: number;
  grossAmount: string;
}

export interface PaymentMethodSalesMetric {
  method: string;
  paymentsCount: number;
  totalAmount: string;
}

export interface ComboSalesMetric {
  comboId: string | null;
  comboName: string;
  unitsSold: number;
  totalDiscount: string;
}

/** One sales channel: the store counter, WhatsApp, or one event. */
export interface ChannelSalesMetric {
  source: OrderSource;
  eventId: string | null;
  eventName: string | null;
  ordersCount: number;
  totalRevenue: string;
  totalPaid: string;
  pendingBalance: string;
}

export interface SalesReportData {
  range: DateRange & { groupBy: SalesGroupBy };
  summary: SalesSummary;
  series: SalesSeriesPoint[];
  topProducts: TopProductMetric[];
  byCategory: CategorySalesMetric[];
  byPaymentMethod: PaymentMethodSalesMetric[];
  byCombo: ComboSalesMetric[];
  byChannel: ChannelSalesMetric[];
  byDiscountReason?: DiscountReasonSalesRow[];
}

export interface RetentionSummary {
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  retentionRate: number;
}

export interface TopCustomerMetric {
  phone: string;
  name: string | null;
  ordersCount: number;
  totalSpent: string;
  lastOrderAt: string;
}

export interface RetentionReportData {
  range: DateRange;
  summary: RetentionSummary;
  topCustomers: TopCustomerMetric[];
}

export interface PreparationTimesReportData {
  range: DateRange;
  sampleSize: number;
  avgMinutes: number | null;
  p50Minutes: number | null;
  p90Minutes: number | null;
  p95Minutes: number | null;
  withinEstimateCount: number;
  onTimeRate: number | null;
}

export interface ReportResponse<T> {
  data: T;
}

export interface DiscountReasonSalesRow {
  reason: string;
  ordersCount: number;
  totalDiscount: string;
}
