import type { DeliveryMethod, OrderSource, OrderStatus } from '../../../generated/prisma/client.js';

export interface NoticeOrder {
  orderNumber: number;
  source: OrderSource;
  status: OrderStatus;
  deliveryMethod: DeliveryMethod;
  readyNotifiedAt: Date | null;
}

/** What sending one free-text message to the order's chat can end in. */
export type SendNoticeResult = 'sent' | 'no_conversation' | 'outside_window';

export interface OrderNoticeDeps {
  findOrder(orderId: string, isTest: boolean): Promise<NoticeOrder | null>;
  /** Sets readyNotifiedAt if still empty and the order READY; null when someone else did. */
  claim(orderId: string, isTest: boolean): Promise<Date | null>;
  /** Undoes a claim whose message could not be sent. */
  release(orderId: string, isTest: boolean): Promise<void>;
  send(orderId: string, text: string): Promise<SendNoticeResult>;
}
