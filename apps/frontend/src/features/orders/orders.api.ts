import { jsonRequest, request } from '../../lib/http';
import { ORDER_NOTICES_PATH, ORDERS_PATH } from './orders.constants';
import type {
  CancelOrderInput,
  CancellationContext,
  CreateOrderInput,
  CreatedOrder,
  OrderFilters,
  OrderTransition,
  PaginatedOrders,
  OrderDetail,
  RecordOrderPaymentsInput,
  RecordedOrderPayments,
  UpdateOrderInput,
} from './orders.types';

export const ordersApi = {
  getCancellationContext: (orderNumber: number) =>
    request<CancellationContext>(`${ORDERS_PATH}/cancellation-context?orderNumber=${orderNumber}`),

  cancel: (id: string, input: CancelOrderInput) =>
    request<OrderTransition>(
      `${ORDERS_PATH}/${encodeURIComponent(id)}/cancel`,
      jsonRequest('POST', input),
    ),

  /** Kitchen steps from Caja: start preparation, mark ready (the state machine checks the rest). */
  transition: (id: string, to: 'IN_PREPARATION' | 'READY') =>
    request<OrderTransition>(
      `${ORDERS_PATH}/${encodeURIComponent(id)}/transition`,
      jsonRequest('POST', { to }),
    ),

  deliver: (id: string) =>
    request<OrderTransition>(
      `${ORDERS_PATH}/${encodeURIComponent(id)}/transition`,
      jsonRequest('POST', { to: 'DELIVERED' }),
    ),

  /** Tells a WhatsApp customer their READY order is ready / on its way (once). */
  notifyCustomer: (id: string) =>
    request<{ readyNotifiedAt: string }>(
      `${ORDER_NOTICES_PATH}/${encodeURIComponent(id)}`,
      jsonRequest('POST', {}),
    ),

  create: (input: CreateOrderInput) =>
    request<CreatedOrder>(ORDERS_PATH, jsonRequest('POST', input)),

  list: (filters: OrderFilters) => {
    const params = new URLSearchParams();
    if (filters.page && filters.page > 1) params.append('page', filters.page.toString());
    if (filters.search) params.append('search', filters.search);
    if (filters.deliveryMethod) params.append('deliveryMethod', filters.deliveryMethod);
    if (filters.eventId) params.append('eventId', filters.eventId);
    if (filters.customerPhone) params.append('customerPhone', filters.customerPhone);
    if (filters.scheduledFrom) params.append('scheduledFrom', filters.scheduledFrom);
    if (filters.scheduledTo) params.append('scheduledTo', filters.scheduledTo);
    if (filters.status) {
      filters.status.forEach((st) => params.append('status', st));
    }
    if (filters.paymentStatus) {
      filters.paymentStatus.forEach((ps) => params.append('paymentStatus', ps));
    }
    return request<PaginatedOrders>(`${ORDERS_PATH}?${params.toString()}`);
  },

  update: (id: string, input: UpdateOrderInput) =>
    request<unknown>(`${ORDERS_PATH}/${encodeURIComponent(id)}`, jsonRequest('PATCH', input)),

  getDetail: (id: string) => request<OrderDetail>(`${ORDERS_PATH}/${encodeURIComponent(id)}`),

  recordPayments: (id: string, input: RecordOrderPaymentsInput) =>
    request<RecordedOrderPayments>(
      `${ORDERS_PATH}/${encodeURIComponent(id)}/payments`,
      jsonRequest('POST', input),
    ),
};
