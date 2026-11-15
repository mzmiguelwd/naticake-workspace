import type { OrderListItem } from './orders.types';

const READY_NOTIFICATION_GRACE_MS = 5 * 60 * 1000;

export function shouldShowNoNotificationIndicator(
  order: Pick<OrderListItem, 'status' | 'readyAt' | 'readyNotifiedAt'>,
  now: number,
): boolean {
  if (order.status !== 'READY' || order.readyNotifiedAt !== null || !order.readyAt) return false;
  return now - new Date(order.readyAt).getTime() >= READY_NOTIFICATION_GRACE_MS;
}
