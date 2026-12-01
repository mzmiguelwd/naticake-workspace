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

export function getPresetRange(
  preset: Exclude<MetricsPreset, 'custom'>,
  now = new Date(),
): DateRange {
  const to = formatBogotaDate(now);

  if (preset === 'today') {
    return { from: to, to };
  }

  if (preset === 'yesterday') {
    const yesterday = formatBogotaDate(new Date(now.getTime() - DAY_MS));
    return { from: yesterday, to: yesterday };
  }

  if (preset === '7d') {
    return { from: formatBogotaDate(new Date(now.getTime() - 6 * DAY_MS)), to };
  }

  if (preset === '30d') {
    return { from: formatBogotaDate(new Date(now.getTime() - 29 * DAY_MS)), to };
  }

  // 'month': first day of the current month in Bogota
  return { from: `${to.slice(0, 8)}01`, to };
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
