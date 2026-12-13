import { formatCurrency } from '../../utils/currency';
import {
  BACKDATED_THRESHOLD_MS,
  DISPLAY_LOCALE,
  ORDER_CUSTOMER_FALLBACK,
  READY_NOTIFICATION_GRACE_MS,
  TEST_ORDER_PREFIX,
} from './orders.constants';
import type { OrderDetail, OrderListItem, OrderPayment } from './orders.types';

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

/** The customer's name, or who the order belongs to when it has none. */
export function orderCustomerLabel({
  customerName,
  isBulkEntry,
}: Pick<OrderListItem, 'customerName' | 'isBulkEntry'>): string {
  if (customerName) return customerName;
  return isBulkEntry ? ORDER_CUSTOMER_FALLBACK.bulk : ORDER_CUSTOMER_FALLBACK.counter;
}

/** What is still owed, never negative, rounded to cents. */
export function orderBalance(total: number | undefined, paid: number | undefined): number {
  return Math.max(0, Math.round(((total ?? 0) - (paid ?? 0)) * 100) / 100);
}

/** Sum of the confirmed payments (pending, rejected and refunded ones do not count). */
export function confirmedPaidOf(payments: OrderPayment[] | undefined): number {
  return (payments ?? [])
    .filter((payment) => payment.status === 'CONFIRMED')
    .reduce((sum, payment) => sum + payment.amount, 0);
}

/**
 * When the sale was entered in the system, if that is not its sale date (a past-date bulk
 * record); null otherwise.
 */
export function backdatedEntryAt(
  order: Pick<OrderDetail, 'createdAt' | 'statusHistory'>,
): string | null {
  const enteredAt = order.statusHistory.find((entry) => entry.fromStatus === null)?.createdAt;
  if (!enteredAt) return null;
  const gap = Math.abs(Date.parse(enteredAt) - Date.parse(order.createdAt));
  return gap > BACKDATED_THRESHOLD_MS ? enteredAt : null;
}

export interface OrderDetailPermissions {
  viewFinancials: boolean;
  confirmPayments: boolean;
  deliver: boolean;
  edit: boolean;
  cancel: boolean;
}

export interface OrderDetailActions {
  canPay: boolean;
  canDeliver: boolean;
  canEdit: boolean;
  canCancel: boolean;
}

/** Which actions the detail panel offers for an order, given the user's permissions. */
export function orderDetailActions(
  order: Pick<OrderDetail, 'status' | 'paymentStatus'>,
  balance: number,
  perms: OrderDetailPermissions,
  allowEditDelivered = false,
): OrderDetailActions {
  const isOpen = order.status !== 'CANCELLED';
  const isDelivered = order.status === 'DELIVERED';
  return {
    canPay:
      isOpen &&
      perms.confirmPayments &&
      perms.viewFinancials &&
      order.paymentStatus !== 'PAID' &&
      balance > 0,
    canDeliver: isOpen && perms.deliver && !isDelivered,
    canEdit: isOpen && perms.edit && (allowEditDelivered || !isDelivered),
    canCancel: isOpen && perms.cancel,
  };
}
