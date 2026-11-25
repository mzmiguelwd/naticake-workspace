import { formatCurrency } from '../../utils/currency';
import { DISPLAY_LOCALE, READY_NOTIFICATION_GRACE_MS, TEST_ORDER_PREFIX } from './orders.constants';
import type { OrderListItem } from './orders.types';

const dateTimeFormat = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
  dateStyle: 'short',
  timeStyle: 'short',
});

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

export function formatReadyCount(count: number): string {
  return count === 1 ? '1 pedido listo' : `${count} pedidos listos`;
}

/** True when the order has been ready for too long without a notification (RF-HU11-5). */
export function isOverdueNotification(
  { readyAt, readyNotifiedAt }: Pick<OrderListItem, 'readyAt' | 'readyNotifiedAt'>,
  nowMs = Date.now(),
): boolean {
  if (readyNotifiedAt !== null || readyAt === null) return false;

  const readyTime = new Date(readyAt).getTime();

  return !Number.isNaN(readyTime) && nowMs - readyTime > READY_NOTIFICATION_GRACE_MS;
}
