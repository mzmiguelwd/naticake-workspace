import { BUSINESS_TIME_ZONE } from '../../shared/time/business-calendar.js';

const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', {
  timeZone: BUSINESS_TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** `45000` → `$45.000` (RNF-G4). Non-breaking spaces are normalized for WhatsApp. */
export function formatCop(amount: number): string {
  return copFormatter.format(amount).replace(/\s/g, '');
}

/** Instant → `martes, 8 de diciembre, 3:00 p. m.` in Bogota time. */
export function formatLocalDateTime(instant: Date): string {
  return dateTimeFormatter.format(instant).replace(/\u00a0|\u202f/g, ' ');
}

/** Local date `2026-12-08` → `martes, 8 de diciembre`. */
export function formatLocalDate(date: string): string {
  return dateFormatter.format(new Date(`${date}T00:00:00.000Z`));
}

/** Customer-facing order status (RF-HU25-3). */
export const ORDER_STATUS_LABELS = {
  PENDING: 'Recibido, en espera de preparación',
  IN_PREPARATION: 'En preparación 👩‍🍳',
  READY: 'Listo ✅',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
} as const;

export const PAYMENT_STATUS_LABELS = {
  UNPAID: 'Pendiente de pago',
  PARTIALLY_PAID: 'Pago parcial',
  PAID: 'Pagado',
} as const;

/** `1050` → `5:30 p. m.`, `720` → `12:00 m.` (Colombian style). */
export function formatMinute12h(minuteOfDay: number): string {
  const hours = Math.floor(minuteOfDay / 60);
  const minutes = String(minuteOfDay % 60).padStart(2, '0');
  if (hours === 12 && minutes === '00') return '12:00 m.';
  const suffix = hours < 12 ? 'a. m.' : 'p. m.';
  return `${hours % 12 === 0 ? 12 : hours % 12}:${minutes} ${suffix}`;
}

const shortDateFormatter = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

/** Local date `2026-12-10` → `jue 10 dic`. */
export function formatShortLocalDate(date: string): string {
  return shortDateFormatter
    .format(new Date(`${date}T00:00:00.000Z`))
    .replace(/[.,]/g, '')
    .replace(/\s+/g, ' ')
    .replace(' de ', ' ');
}
