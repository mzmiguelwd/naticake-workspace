/** Mirrors the backend contract (apps/backend/src/modules/orders/orders.types.ts). */

export type OrderStatus =
  'PENDING_PAYMENT' | 'PAID' | 'IN_PREPARATION' | 'READY' | 'DELIVERED' | 'CANCELLED';

export type DeliveryMethod = 'PICKUP' | 'DELIVERY';

export type CancellationContext = {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  requiresRefundConfirmation: boolean;
};

export type CancelOrderInput = { reason: string; refundConfirmed?: boolean };

/** Dates arrive as ISO strings. */
export type OrderTransition = {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  isTest: boolean;
  paidAt: string | null;
  preparationStartedAt: string | null;
  readyAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
};

/** `subtotal`, `total` and `deliveryFee` are absent without `orders:view_financials`. */
export type OrderListItem = {
  id: string;
  orderNumber: number;
  customerPhone: string;
  customerName: string | null;
  status: OrderStatus;
  isTest: boolean;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  scheduledFor: string;
  createdAt: string;
  readyAt: string | null;
  deliveredAt: string | null;
  readyNotifiedAt: string | null;
  items: { id: string; productId: string; name: string; quantity: number }[];
  subtotal?: number;
  total?: number;
  deliveryFee?: number;
};

export type PaginatedOrders = {
  data: OrderListItem[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};

export type CreateOrderItemInput = {
  productId: string;
  quantity: number;
};

export type CreateOrderInput = {
  customerPhone: string;
  customerName?: string;
  items: CreateOrderItemInput[];
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string;
  deliveryNotes?: string;
  deliveryFee?: number;
  scheduledFor: string;
};

export type CreatedOrderItem = {
  id: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type CreatedOrder = {
  id: string;
  orderNumber: number;
  customerPhone: string;
  customerName: string | null;
  status: 'PENDING_PAYMENT';
  isTest: boolean;
  source: 'POS' | 'WHATSAPP';
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  deliveryFee: number;
  scheduledFor: string;
  subtotal: number;
  total: number;
  createdAt: string;
  items: CreatedOrderItem[];
};
