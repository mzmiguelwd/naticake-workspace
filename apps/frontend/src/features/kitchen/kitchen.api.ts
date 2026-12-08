import { jsonRequest, request } from '../../lib/http';
import { KDS_PATH, KDS_STREAM_PATH, ORDER_NOTICES_PATH, ORDERS_PATH } from './kitchen.constants';
import type {
  KdsQueueResponse,
  KdsStreamTicketResponse,
  KdsTransitionTarget,
} from './kitchen.types';

export const kitchenApi = {
  getQueue: () => request<KdsQueueResponse>(`${KDS_PATH}/queue`),

  createStreamTicket: () =>
    request<KdsStreamTicketResponse>(`${KDS_PATH}/stream-ticket`, { method: 'POST' }),

  transitionOrder: (orderId: string, to: KdsTransitionTarget) =>
    request<unknown>(
      `${ORDERS_PATH}/${encodeURIComponent(orderId)}/transition`,
      jsonRequest('POST', { to }),
    ),

  /** Tells a WhatsApp customer their READY order is ready / on its way (once). */
  notifyCustomer: (orderId: string) =>
    request<{ readyNotifiedAt: string }>(
      `${ORDER_NOTICES_PATH}/${encodeURIComponent(orderId)}`,
      jsonRequest('POST', {}),
    ),

  streamUrl: (ticket: string) => `${KDS_STREAM_PATH}?ticket=${encodeURIComponent(ticket)}`,
};
