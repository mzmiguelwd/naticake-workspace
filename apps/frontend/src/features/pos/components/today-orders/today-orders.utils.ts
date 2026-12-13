import type { OrderListItem, OrderStatus } from '../../../orders/orders.types';

import { TODAY_ORDERS_MESSAGES } from './today-orders.constants';

const FINAL_ORDER_STATUSES = new Set<OrderStatus>(['DELIVERED', 'CANCELLED']);

export const DEFAULT_CUSTOMER_LABEL = TODAY_ORDERS_MESSAGES.defaultCustomer;

export type TodayFilterKey = 'ALL' | 'PENDING' | 'UNPAID' | 'UNDELIVERED' | 'COMPLETED';

export const TODAY_FILTER_KEYS: readonly TodayFilterKey[] = [
  'ALL',
  'PENDING',
  'UNPAID',
  'UNDELIVERED',
  'COMPLETED',
];

export function getTodayDateRange(): { scheduledFrom: string; scheduledTo: string } {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date();
  end.setHours(23, 59, 59, 999);

  return {
    scheduledFrom: start.toISOString(),
    scheduledTo: end.toISOString(),
  };
}

export function calculateOrderBalance(order: Pick<OrderListItem, 'total' | 'paidAmount'>): number {
  const total = order.total ?? 0;
  const paidAmount = order.paidAmount ?? 0;

  return Math.max(0, Math.round((total - paidAmount) * 100) / 100);
}

export function getCustomerDisplayLabel(
  order: Pick<OrderListItem, 'customerName' | 'customerPhone'>,
): string {
  return order.customerName || order.customerPhone || DEFAULT_CUSTOMER_LABEL;
}

export function isOrderFinalStatus(status: OrderStatus): boolean {
  return FINAL_ORDER_STATUSES.has(status);
}

export function filterAndSortTodayOrders(
  orders: readonly OrderListItem[],
  search: string,
): OrderListItem[] {
  const normalizedQuery = search.trim().toLowerCase();
  const digitsOnly = normalizedQuery.replace(/\D/g, '');

  const filtered = normalizedQuery
    ? orders.filter((order) => {
        const matchesOrderNumber =
          digitsOnly.length > 0 && order.orderNumber.toString().includes(digitsOnly);
        const matchesName = order.customerName?.toLowerCase().includes(normalizedQuery) ?? false;
        const matchesPhone = order.customerPhone?.toLowerCase().includes(normalizedQuery) ?? false;

        return matchesOrderNumber || matchesName || matchesPhone;
      })
    : [...orders];

  return filtered.sort((a, b) => {
    const aIsActive = !isOrderFinalStatus(a.status);
    const bIsActive = !isOrderFinalStatus(b.status);

    if (aIsActive && !bIsActive) return -1;
    if (!aIsActive && bIsActive) return 1;

    return new Date(b.scheduledFor).getTime() - new Date(a.scheduledFor).getTime();
  });
}

/** Pendientes: still to deliver or to collect; Completados: delivered and fully paid. */
export function matchesTodayFilter(order: OrderListItem, filter: TodayFilterKey): boolean {
  if (filter === 'ALL') return true;

  const isCancelled = order.status === 'CANCELLED';
  const isDelivered = order.status === 'DELIVERED';
  const hasBalance = calculateOrderBalance(order) > 0;

  if (filter === 'UNPAID') return !isCancelled && hasBalance;
  if (filter === 'UNDELIVERED') return !isCancelled && !isDelivered;
  if (filter === 'PENDING') return !isCancelled && (!isDelivered || hasBalance);

  return isDelivered && !hasBalance;
}

export function countTodayFilters(
  orders: readonly OrderListItem[],
): Record<TodayFilterKey, number> {
  return Object.fromEntries(
    TODAY_FILTER_KEYS.map((key) => [
      key,
      orders.filter((order) => matchesTodayFilter(order, key)).length,
    ]),
  ) as Record<TodayFilterKey, number>;
}

export interface TodayOrderPermissions {
  canViewFinancials: boolean;
  canConfirmPayments: boolean;
  canDeliverOrders: boolean;
  canAdvanceOrders: boolean;
}

/** What a card offers for its order: the next kitchen step, the notice, collecting, delivering. */
export interface TodayOrderActions {
  canStart: boolean;
  canMarkReady: boolean;
  canNotify: boolean;
  wasNotified: boolean;
  canPay: boolean;
  canDeliver: boolean;
}

export function todayOrderActions(
  order: OrderListItem,
  permissions: TodayOrderPermissions,
): TodayOrderActions | null {
  const isActive = order.status !== 'CANCELLED';
  const isReadyWhatsApp = order.status === 'READY' && order.source === 'WHATSAPP';
  const actions: TodayOrderActions = {
    // Caja runs the kitchen steps too: one button for the next step of the order.
    canStart: permissions.canAdvanceOrders && order.status === 'PENDING',
    canMarkReady: permissions.canAdvanceOrders && order.status === 'IN_PREPARATION',
    canNotify: permissions.canDeliverOrders && isReadyWhatsApp && !order.readyNotifiedAt,
    wasNotified: isReadyWhatsApp && Boolean(order.readyNotifiedAt),
    canPay:
      permissions.canConfirmPayments &&
      permissions.canViewFinancials &&
      isActive &&
      calculateOrderBalance(order) > 0,
    canDeliver: permissions.canDeliverOrders && !isOrderFinalStatus(order.status),
  };

  return Object.values(actions).some(Boolean) ? actions : null;
}
