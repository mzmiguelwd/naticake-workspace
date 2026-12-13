import type { ProductSortMode } from './metrics.constants';
import type {
  ChannelSalesMetric,
  DateRange,
  MetricsPreset,
  SalesGroupBy,
  TopProductMetric,
} from './metrics.types';
import { BOGOTA_TIME_ZONE, bogotaDateKey } from '../../utils/date';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Kept under this name for the metrics code; the shared helper is bogotaDateKey. */
export const formatBogotaDate = bogotaDateKey;

export function shiftBogotaDate(dateStr: string, deltaDays: number): string {
  const date = new Date(`${dateStr}T12:00:00-05:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return formatBogotaDate(new Date(date.getTime() + deltaDays * DAY_MS));
}

export function getWeekRange(referenceDateStr: string, maxDateStr?: string): DateRange {
  const ref = new Date(`${referenceDateStr}T12:00:00-05:00`);
  if (Number.isNaN(ref.getTime())) {
    return { from: referenceDateStr, to: referenceDateStr };
  }

  // Monday = 0 ... Sunday = 6
  const dayOfWeek = (ref.getUTCDay() + 6) % 7;
  const from = shiftBogotaDate(referenceDateStr, -dayOfWeek);
  const sunday = shiftBogotaDate(from, 6);
  const to = maxDateStr && sunday > maxDateStr ? maxDateStr : sunday;

  return { from, to };
}

export function getMonthRange(yearMonth: string, maxDateStr?: string): DateRange {
  const [yearStr, monthStr] = yearMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    const today = formatBogotaDate(new Date());
    return { from: `${today.slice(0, 8)}01`, to: today };
  }

  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const from = `${yearStr}-${monthStr.padStart(2, '0')}-01`;
  const monthEnd = `${yearStr}-${monthStr.padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  const to = maxDateStr && monthEnd > maxDateStr ? maxDateStr : monthEnd;

  return { from, to };
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const [yearStr, monthStr] = yearMonth.split('-');
  const date = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1 + deltaMonths, 1));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getPresetRange(
  preset: Exclude<MetricsPreset, 'custom'>,
  now = new Date(),
): DateRange {
  const today = formatBogotaDate(now);

  if (preset === 'day') {
    return { from: today, to: today };
  }

  if (preset === 'week') {
    return getWeekRange(today, today);
  }

  return getMonthRange(today.slice(0, 7), today);
}

export function formatRangeLabel(range: DateRange): string {
  const formatDay = (value: string) => {
    const date = new Date(`${value}T12:00:00-05:00`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('es-CO', {
      timeZone: BOGOTA_TIME_ZONE,
      day: 'numeric',
      month: 'short',
    }).format(date);
  };

  if (range.from === range.to) return formatDay(range.from);
  return `${formatDay(range.from)} – ${formatDay(range.to)}`;
}

export function formatCop(value: string | number): string {
  const numeric = typeof value === 'string' ? Number(value) : value;
  const safe = Number.isFinite(numeric) ? numeric : 0;

  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatShortBucket(bucket: string, groupBy: SalesGroupBy): string {
  const date = new Date(`${bucket}T12:00:00-05:00`);
  if (Number.isNaN(date.getTime())) return bucket;

  if (groupBy === 'month') {
    return new Intl.DateTimeFormat('es-CO', {
      timeZone: BOGOTA_TIME_ZONE,
      month: 'short',
      year: '2-digit',
    }).format(date);
  }

  return new Intl.DateTimeFormat('es-CO', {
    timeZone: BOGOTA_TIME_ZONE,
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;

  return new Intl.DateTimeFormat('es-CO', {
    timeZone: BOGOTA_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatMinutes(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return `${value.toFixed(1)} min`;
}

/**
 * The previous or next day, week or month. Null when the step would start after today (metrics
 * never show the future); a custom range has no steps.
 */
export function stepPeriod(
  preset: MetricsPreset,
  range: DateRange,
  delta: -1 | 1,
  today: string,
): DateRange | null {
  if (preset === 'day') {
    const day = shiftBogotaDate(range.from, delta);
    return day > today ? null : { from: day, to: day };
  }
  if (preset === 'week') {
    const monday = shiftBogotaDate(range.from, delta * 7);
    return monday > today ? null : getWeekRange(monday, today);
  }
  if (preset === 'month') {
    const month = shiftYearMonth(range.from.slice(0, 7), delta);
    return month > today.slice(0, 7) ? null : getMonthRange(month, today);
  }
  return null;
}

/** Whether "next" has somewhere to go (the period does not reach today yet). */
export function canStepForward(preset: MetricsPreset, range: DateRange, today: string): boolean {
  if (preset === 'day') return range.from < today;
  if (preset === 'week') return range.to < today;
  if (preset === 'month') return range.from.slice(0, 7) < today.slice(0, 7);
  return false;
}

/** Whole percentage of part over total, 0 when there is no total. */
export function percentOf(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

/** Best sellers first, by units or by revenue. */
export function sortProducts(products: TopProductMetric[], mode: ProductSortMode) {
  const value = (product: TopProductMetric) =>
    mode === 'revenue' ? Number(product.grossAmount) || 0 : product.unitsSold;
  return [...products].sort((a, b) => value(b) - value(a));
}

/** The value a product bar is drawn with, for the current sort. */
export function productBarValue(product: TopProductMetric, mode: ProductSortMode): number {
  return mode === 'revenue' ? Number(product.grossAmount) || 0 : product.unitsSold;
}

export type SalesChannelKind = 'event' | 'whatsapp' | 'store';

/** Events first by name; outside events, WhatsApp and the store counter are separate channels. */
export function salesChannelKind(
  row: Pick<ChannelSalesMetric, 'source' | 'eventId'>,
): SalesChannelKind {
  if (row.eventId) return 'event';
  return row.source === 'WHATSAPP' ? 'whatsapp' : 'store';
}

/** Stable React key: one row per channel and event. */
export function salesChannelKey(row: Pick<ChannelSalesMetric, 'source' | 'eventId'>): string {
  return `${row.source}:${row.eventId ?? 'none'}`;
}
