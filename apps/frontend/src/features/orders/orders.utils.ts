import { formatCurrency } from '../../utils/currency';
import { DISPLAY_LOCALE, READY_NOTIFICATION_GRACE_MS, TEST_ORDER_PREFIX } from './orders.constants';
import type { OrderListItem } from './orders.types';

const dateTimeFormat = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
  dateStyle: 'short',
  timeStyle: 'short',
});
const timeFormat = new Intl.DateTimeFormat(DISPLAY_LOCALE, { timeStyle: 'short' });

export const formatTime = (iso: string): string => timeFormat.format(new Date(iso));

export const formatScheduled = (iso: string): string => dateTimeFormat.format(new Date(iso));

/** Formats an order amount as COP currency without decimals. */
export const formatAmount = (amount: number): string => formatCurrency(amount);

/** "T-105" for test orders, "#105" for real ones. */
export function formatOrderNumber({
  orderNumber,
  isTest,
}: Pick<OrderListItem, 'orderNumber' | 'isTest'>): string {
  return isTest ? `${TEST_ORDER_PREFIX}${orderNumber}` : `#${orderNumber}`;
}

/**
 * True when a ready WhatsApp order still has no customer notice and it is time to give it: the
 * delivery time is less than the grace period away, and the order has been ready at least that
 * long (RF-HU11-5). Orders ready early for a later delivery are not flagged yet.
 */
export function isOverdueNotification(
  {
    source,
    readyAt,
    readyNotifiedAt,
    scheduledFor,
  }: Pick<OrderListItem, 'source' | 'readyAt' | 'readyNotifiedAt' | 'scheduledFor'>,
  nowMs = Date.now(),
): boolean {
  if (source !== 'WHATSAPP' || readyNotifiedAt !== null || readyAt === null) return false;

  const readyTime = new Date(readyAt).getTime();
  const scheduledTime = new Date(scheduledFor).getTime();
  if (Number.isNaN(readyTime) || Number.isNaN(scheduledTime)) return false;

  const dueAt = Math.max(
    readyTime + READY_NOTIFICATION_GRACE_MS,
    scheduledTime - READY_NOTIFICATION_GRACE_MS,
  );
  return nowMs > dueAt;
}
