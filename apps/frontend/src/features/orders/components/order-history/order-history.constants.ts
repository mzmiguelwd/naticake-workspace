import type { OrderPaymentStatus, OrderStatus } from '../../orders.types';

/** A filter of an order history (a customer's or an event's), with its empty message. */
export interface OrderHistoryFilter<Key extends string = string> {
  value: Key;
  label: string;
  statuses?: OrderStatus[];
  paymentStatuses?: OrderPaymentStatus[];
  empty: string;
}

export const OPEN_STATUSES: OrderStatus[] = ['PENDING', 'IN_PREPARATION', 'READY'];
export const UNPAID_STATUSES: OrderPaymentStatus[] = ['UNPAID', 'PARTIALLY_PAID'];

/** Shared copy of the order histories (Spanish). */
export const ORDER_HISTORY_MESSAGES = {
  count: (total: number, filtered: boolean) =>
    `${total} ${filtered ? 'resultado' : 'pedido'}${total === 1 ? '' : 's'}`,
  loading: 'Cargando pedidos',
  viewAll: 'Ver todos',
} as const;

/** Status and payment filters of one history filter (undefined clears them). */
export function historyFilterQuery<Key extends string>(
  filters: OrderHistoryFilter<Key>[],
  key: Key,
) {
  const option = filters.find((item) => item.value === key);
  return { status: option?.statuses, paymentStatus: option?.paymentStatuses };
}
