import type { OrderListItem, OrderStatus } from '../../../orders/orders.types';

const FINAL_ORDER_STATUSES = new Set<OrderStatus>(['DELIVERED', 'CANCELLED']);

export const DEFAULT_CUSTOMER_LABEL = 'Cliente mostrador';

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
