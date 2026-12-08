export type KdsOrderStatus = 'PENDING' | 'IN_PREPARATION' | 'READY' | 'DELIVERED' | 'CANCELLED';
export type KdsDeliveryMethod = 'PICKUP' | 'DELIVERY';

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
  status: KdsOrderStatus;
  /** WHATSAPP orders can be told they are ready / on their way. */
  source: 'WHATSAPP' | 'POS';
  deliveryMethod: KdsDeliveryMethod;
  scheduledFor: string;
  /** When the customer was told; null if not yet. */
  readyNotifiedAt: string | null;
  preparationStartedAt: string | null;
  maxPrepTimeMinutes: number;
  customerName: string | null;
  deliveryNotes: string | null;
  eventName: string | null;
  items: KdsQueueItemProduct[];
}

export interface KdsQueueResponse {
  data: KdsQueueItem[];
}

export interface KdsStreamTicketResponse {
  ticket: string;
  expiresInSeconds: number;
}

export interface KdsRemovedPayload {
  id: string;
  orderNumber: number;
  status: KdsOrderStatus;
}

export type KdsConnectionState = 'connecting' | 'connected' | 'reconnecting';

export type KdsTransitionTarget = 'PENDING' | 'IN_PREPARATION' | 'READY' | 'DELIVERED';
export type KdsFilter = 'ALL' | 'PENDING' | 'IN_PREPARATION' | 'READY';
