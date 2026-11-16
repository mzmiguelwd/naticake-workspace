import { jsonRequest, request } from '../../lib/http';
import { FIRST_PAGE, ORDERS_PATH, READY_ORDERS_STATUS } from './orders.constants';
import type {
  CancelOrderInput,
  CancellationContext,
  CreateOrderInput,
  CreatedOrder,
  OrderTransition,
  PaginatedOrders,
} from './orders.types';

export const ordersApi = {
  getCancellationContext: (orderNumber: number) =>
    request<CancellationContext>(`${ORDERS_PATH}/cancellation-context?orderNumber=${orderNumber}`),

  cancel: (id: string, input: CancelOrderInput) =>
    request<OrderTransition>(
      `${ORDERS_PATH}/${encodeURIComponent(id)}/cancel`,
      jsonRequest('POST', input),
    ),

  listReady: (page = FIRST_PAGE) =>
    request<PaginatedOrders>(`${ORDERS_PATH}?status=${READY_ORDERS_STATUS}&page=${page}`),

  deliver: (id: string) =>
    request<OrderTransition>(
      `${ORDERS_PATH}/${encodeURIComponent(id)}/transition`,
      jsonRequest('POST', { to: 'DELIVERED' }),
    ),

  create: (input: CreateOrderInput) =>
    request<CreatedOrder>(ORDERS_PATH, jsonRequest('POST', input)),
};
