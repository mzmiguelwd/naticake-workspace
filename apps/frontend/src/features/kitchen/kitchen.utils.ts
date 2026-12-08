import { KDS_URGENT_THRESHOLD_MINUTES } from './kitchen.constants';
import type { KdsQueueItem } from './kitchen.types';

const ACTIVE_KDS_STATUSES = new Set(['PENDING', 'IN_PREPARATION', 'READY']);
const MINUTE_MS = 60_000;
const DAY_MINUTES = 24 * 60;
const BOGOTA_TZ = 'America/Bogota';

export type ScheduleUrgency = 'overdue' | 'urgent' | 'normal';

export interface ScheduleCountdown {
  label: string;
  urgency: ScheduleUrgency;
}

export function formatOrderNumber(orderNumber: number, isTest: boolean): string {
  return isTest ? `T-#${orderNumber}` : `#${orderNumber}`;
}

export function sortQueue(items: KdsQueueItem[]): KdsQueueItem[] {
  return [...items].sort((a, b) => {
    const timeDiff = Date.parse(a.scheduledFor) - Date.parse(b.scheduledFor);
    if (timeDiff !== 0) return timeDiff;
    return a.orderNumber - b.orderNumber;
  });
}

export function upsertQueueItem(current: KdsQueueItem[], incoming: KdsQueueItem): KdsQueueItem[] {
  const withoutIncoming = current.filter((item) => item.id !== incoming.id);
  if (!ACTIVE_KDS_STATUSES.has(incoming.status)) {
    return withoutIncoming;
  }
  return sortQueue([...withoutIncoming, incoming]);
}

export function removeQueueItem(current: KdsQueueItem[], orderId: string): KdsQueueItem[] {
  return current.filter((item) => item.id !== orderId);
}

export function isUrgentOrder(scheduledFor: string, nowMs: number): boolean {
  const diffMinutes = (Date.parse(scheduledFor) - nowMs) / MINUTE_MS;
  return diffMinutes <= KDS_URGENT_THRESHOLD_MINUTES;
}

export function getElapsedMinutes(preparationStartedAt: string | null, nowMs: number): number {
  if (!preparationStartedAt) return 0;
  return Math.max(0, Math.floor((nowMs - Date.parse(preparationStartedAt)) / MINUTE_MS));
}

function formatDuration(totalMinutes: number): string {
  const mins = Math.max(1, Math.round(totalMinutes));
  if (mins < 60) return `${mins} min`;

  if (mins < DAY_MINUTES) {
    const hours = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hours} h ${rem} min` : `${hours} h`;
  }

  const days = Math.floor(mins / DAY_MINUTES);
  return days === 1 ? '1 día' : `${days} días`;
}

export function getScheduleCountdown(
  scheduledFor: string,
  maxPrepTimeMinutes: number,
  nowMs: number,
): ScheduleCountdown {
  const diffMinutes = Math.round((Date.parse(scheduledFor) - nowMs) / MINUTE_MS);

  if (diffMinutes < 0) {
    return { label: `Atrasado ${formatDuration(-diffMinutes)}`, urgency: 'overdue' };
  }

  if (diffMinutes === 0) {
    return { label: 'Entrega ahora', urgency: 'overdue' };
  }

  if (maxPrepTimeMinutes > 0 && diffMinutes <= maxPrepTimeMinutes) {
    return { label: `Faltan ${formatDuration(diffMinutes)} · Iniciar ya`, urgency: 'urgent' };
  }

  if (diffMinutes <= KDS_URGENT_THRESHOLD_MINUTES) {
    return { label: `Faltan ${formatDuration(diffMinutes)}`, urgency: 'urgent' };
  }

  return { label: `En ${formatDuration(diffMinutes)}`, urgency: 'normal' };
}

function getBogotaDayKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: BOGOTA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function formatScheduledDateTime(isoDate: string, nowMs: number): string {
  const target = new Date(isoDate);
  const now = new Date(nowMs);
  const tomorrow = new Date(nowMs + DAY_MINUTES * MINUTE_MS);

  const time = new Intl.DateTimeFormat('es-CO', {
    timeZone: BOGOTA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(target);

  const targetKey = getBogotaDayKey(target);
  if (targetKey === getBogotaDayKey(now)) return `Hoy, ${time}`;
  if (targetKey === getBogotaDayKey(tomorrow)) return `Mañana, ${time}`;

  const dateLabel = new Intl.DateTimeFormat('es-CO', {
    timeZone: BOGOTA_TZ,
    day: 'numeric',
    month: 'short',
  }).format(target);

  return `${dateLabel}, ${time}`;
}

/**
 * Splits the queue into what Cocina works on today (including late orders from past days) and
 * what is scheduled for later days, which can still be started early.
 */
export function splitByDay(
  orders: KdsQueueItem[],
  nowMs: number,
): { today: KdsQueueItem[]; upcoming: KdsQueueItem[] } {
  const todayKey = getBogotaDayKey(new Date(nowMs));
  const today: KdsQueueItem[] = [];
  const upcoming: KdsQueueItem[] = [];

  for (const order of orders) {
    const key = getBogotaDayKey(new Date(order.scheduledFor));
    (key <= todayKey ? today : upcoming).push(order);
  }
  return { today, upcoming };
}
