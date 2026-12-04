import type { DateRange, MetricsPreset, SalesGroupBy } from './metrics.types';

const BOGOTA_TZ = 'America/Bogota';
const DAY_MS = 24 * 60 * 60 * 1000;

export function formatBogotaDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: BOGOTA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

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
      timeZone: BOGOTA_TZ,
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
      timeZone: BOGOTA_TZ,
      month: 'short',
      year: '2-digit',
    }).format(date);
  }

  return new Intl.DateTimeFormat('es-CO', {
    timeZone: BOGOTA_TZ,
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;

  return new Intl.DateTimeFormat('es-CO', {
    timeZone: BOGOTA_TZ,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatMinutes(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return `${value.toFixed(1)} min`;
}
