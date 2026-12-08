import type { DeliveryMethod, OrderSource, OrderStatus } from '../../generated/prisma/client.js';

export interface KdsQueueItemProduct {
  id: string;
  productId: string;
  name: string;
  quantity: number;
}

export interface KdsQueueItem {
  id: string;
  orderNumber: number;
  isTest: boolean;
  status: OrderStatus;
  /** WHATSAPP orders can be told they are ready / on their way. */
  source: OrderSource;
  deliveryMethod: DeliveryMethod;
  scheduledFor: string;
  /** When the customer was told (manual notice); null if not yet. */
  readyNotifiedAt: string | null;
  preparationStartedAt: string | null;
  maxPrepTimeMinutes: number;
  customerName: string | null;
  deliveryNotes: string | null;
  eventName: string | null;
  items: KdsQueueItemProduct[];
}

export interface KdsStreamTicketResponse {
  ticket: string;
  expiresInSeconds: number;
}

export interface KdsTicketPayload {
  userId: string;
  isTest: boolean;
  canViewFinancials: boolean;
  expiresAt: number;
}

export interface KdsRemovedPayload {
  id: string;
  orderNumber: number;
  status: OrderStatus;
}
