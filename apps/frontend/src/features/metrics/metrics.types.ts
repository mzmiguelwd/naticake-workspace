export type SalesGroupBy = 'day' | 'week' | 'month';
export type MetricsPreset = 'today' | 'yesterday' | '7d' | '30d' | 'month' | 'custom';
export type MetricsTab = 'sales' | 'retention' | 'prep';

export interface DateRange {
  from: string;
  to: string;
}

export interface SalesSummary {
  ordersCount: number;
  grossSubtotal: string;
  netSales: string;
  deliveryFees: string;
  totalRevenue: string;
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

export interface SalesReportData {
  range: DateRange & { groupBy: SalesGroupBy };
  summary: SalesSummary;
  series: SalesSeriesPoint[];
  topProducts: TopProductMetric[];
  byCategory: CategorySalesMetric[];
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
