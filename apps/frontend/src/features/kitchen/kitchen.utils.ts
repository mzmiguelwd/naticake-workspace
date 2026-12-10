import { KDS_MESSAGES, KDS_URGENT_THRESHOLD_MINUTES } from './kitchen.constants';
import type { KdsQueueItem } from './kitchen.types';
import { BOGOTA_TIME_ZONE, bogotaDateKey } from '../../utils/date';

const ACTIVE_KDS_STATUSES = new Set(['PENDING', 'IN_PREPARATION', 'READY']);
const MINUTE_MS = 60_000;
const DAY_MINUTES = 24 * 60;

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
  const D = KDS_MESSAGES.duration;
  const mins = Math.max(1, Math.round(totalMinutes));
  if (mins < 60) return D.minutes(mins);
  if (mins < DAY_MINUTES) return D.hours(Math.floor(mins / 60), mins % 60);
  return D.days(Math.floor(mins / DAY_MINUTES));
}

export function getScheduleCountdown(
  scheduledFor: string,
  maxPrepTimeMinutes: number,
  nowMs: number,
): ScheduleCountdown {
  const C = KDS_MESSAGES.countdown;
  const diffMinutes = Math.round((Date.parse(scheduledFor) - nowMs) / MINUTE_MS);

  if (diffMinutes < 0) {
    return { label: C.overdue(formatDuration(-diffMinutes)), urgency: 'overdue' };
  }

  if (diffMinutes === 0) {
    return { label: C.now, urgency: 'overdue' };
  }

  if (maxPrepTimeMinutes > 0 && diffMinutes <= maxPrepTimeMinutes) {
    return { label: C.startNow(formatDuration(diffMinutes)), urgency: 'urgent' };
  }

  if (diffMinutes <= KDS_URGENT_THRESHOLD_MINUTES) {
    return { label: C.remaining(formatDuration(diffMinutes)), urgency: 'urgent' };
  }

  return { label: C.later(formatDuration(diffMinutes)), urgency: 'normal' };
}

export function formatScheduledDateTime(isoDate: string, nowMs: number): string {
  const target = new Date(isoDate);
  const now = new Date(nowMs);
  const tomorrow = new Date(nowMs + DAY_MINUTES * MINUTE_MS);

  const time = new Intl.DateTimeFormat('es-CO', {
    timeZone: BOGOTA_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(target);

  const targetKey = bogotaDateKey(target);
  if (targetKey === bogotaDateKey(now)) return KDS_MESSAGES.today(time);
  if (targetKey === bogotaDateKey(tomorrow)) return KDS_MESSAGES.tomorrow(time);

  const dateLabel = new Intl.DateTimeFormat('es-CO', {
    timeZone: BOGOTA_TIME_ZONE,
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
  const todayKey = bogotaDateKey(new Date(nowMs));
  const today: KdsQueueItem[] = [];
  const upcoming: KdsQueueItem[] = [];

  for (const order of orders) {
    const key = bogotaDateKey(new Date(order.scheduledFor));
    (key <= todayKey ? today : upcoming).push(order);
  }
  return { today, upcoming };
}

/** How a card is highlighted: by status, and while pending by how close its delivery is. */
export type KitchenCardTone = 'ready' | 'prep' | 'prepOverdue' | 'overdue' | 'urgent' | 'normal';

export function kitchenCardTone(
  status: KdsQueueItem['status'],
  urgency: ScheduleUrgency,
  isPrepOverdue: boolean,
): KitchenCardTone {
  if (status === 'READY') return 'ready';
  if (status === 'IN_PREPARATION') return isPrepOverdue ? 'prepOverdue' : 'prep';
  return urgency;
}

/** Minutes in preparation and whether it already took longer than its slowest product. */
export function preparationProgress(order: KdsQueueItem, nowMs: number) {
  if (order.status !== 'IN_PREPARATION') return { elapsedMinutes: 0, isPrepOverdue: false };
  const elapsedMinutes = getElapsedMinutes(order.preparationStartedAt, nowMs);
  return {
    elapsedMinutes,
    isPrepOverdue: order.maxPrepTimeMinutes > 0 && elapsedMinutes > order.maxPrepTimeMinutes,
  };
}
