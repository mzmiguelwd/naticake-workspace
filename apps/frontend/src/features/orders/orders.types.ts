/** Mirrors the backend contract (apps/backend/src/modules/orders/orders.types.ts). */

export type OrderStatus = 'PENDING' | 'IN_PREPARATION' | 'READY' | 'DELIVERED' | 'CANCELLED';

export type OrderPaymentStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';

export type DeliveryMethod = 'PICKUP' | 'DELIVERY';
export type OrderSource = 'WHATSAPP' | 'POS';
/** PAYMENT_GATEWAY is set only by the online payment webhook, never chosen by staff. */
export type PaymentMethod = 'UNSPECIFIED' | 'BANK_TRANSFER' | 'CARD' | 'CASH' | 'PAYMENT_GATEWAY';
export type PaymentStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'REFUNDED';
export type InitialOrderStatus = 'PENDING' | 'DELIVERED';

export interface PaymentEntry {
  method: PaymentMethod;
  amount: number;
}

export type CancellationContext = {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  requiresRefundConfirmation: boolean;
};

export type CancelOrderInput = {
  reason: string;
  refundConfirmed?: boolean;
};

/** Dates arrive as ISO strings. */
export type OrderTransition = {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  isTest: boolean;
  paidAt: string | null;
  preparationStartedAt: string | null;
  readyAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
};

/** `subtotal`, `total`, `paidAmount` and `deliveryFee` are absent without `orders:view_financials`. */
export type OrderListItem = {
  id: string;
  orderNumber: number;
  eventId: string | null;
  customerPhone: string | null;
  customerName: string | null;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  isTest: boolean;
  isBulkEntry?: boolean;
  /** WhatsApp orders can be told they are ready / on their way. */
  source: OrderSource;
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
  discount?: number;
  discountReason?: string | null;
  total?: number;
  paidAmount?: number;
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

export interface OrderDiscountEntry {
  reason: string;
  amount: number;
}

export type CreateOrderInput = {
  customerPhone?: string;
  customerName?: string;
  items: CreateOrderItemInput[];
  combos?: { comboId: string; quantity: number }[];
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string;
  deliveryNotes?: string;
  deliveryFee?: number;
  discount?: number;
  discountReason?: string;
  discounts?: OrderDiscountEntry[];
  scheduledFor: string;
  recordedAt?: string;
  eventId?: string;
  initialStatus?: InitialOrderStatus;
  isBulkEntry?: boolean;
  initialPayments?: PaymentEntry[];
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
  eventId: string | null;
  customerPhone: string | null;
  customerName: string | null;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  isTest: boolean;
  isBulkEntry: boolean;
  source: 'POS' | 'WHATSAPP';
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  deliveryFee: number;
  scheduledFor: string;
  subtotal: number;
  discount: number;
  discountReason: string | null;
  total: number;
  createdAt: string;
  items: CreatedOrderItem[];
};

export type OrderFilters = {
  status?: OrderStatus[];
  paymentStatus?: OrderPaymentStatus[];
  eventId?: string;
  customerPhone?: string;
  deliveryMethod?: DeliveryMethod;
  scheduledFrom?: string;
  scheduledTo?: string;
  search?: string;
  page?: number;
};

export type OrderStatusChange = {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  reason: string | null;
  createdAt: string;
  changedBy: { id: string; name: string } | null;
};

export type OrderPayment = {
  id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  reference: string | null;
  createdAt: string;
  confirmedAt: string | null;
  confirmedBy: { id: string; name: string } | null;
};

export type OrderDetailItem = {
  id: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice?: number;
  lineTotal?: number;
};

export type OrderDetail = Omit<OrderListItem, 'items'> & {
  items: OrderDetailItem[];
  statusHistory: OrderStatusChange[];
  auditLogs: OrderAuditLog[];
  payments?: OrderPayment[];
};

export type RecordOrderPaymentEntry = {
  method: PaymentMethod;
  amount: number;
  reference?: string;
};

export type RecordOrderPaymentsInput = {
  payments: RecordOrderPaymentEntry[];
};

export type RecordedOrderPayments = {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  isTest: boolean;
  total: number;
  paidAmount: number;
  balance: number;
  paidAt: string | null;
};

export type OrderAuditAction = 'DETAILS_UPDATED' | 'ITEMS_UPDATED' | 'PAYMENT_VOIDED';

export type OrderAuditLog = {
  id: string;
  action: OrderAuditAction;
  reason: string | null;
  changes: Record<string, { from: unknown; to: unknown }>;
  createdAt: string;
  changedBy: { id: string; name: string } | null;
};

export type UpdateOrderInput = {
  customerPhone?: string | null;
  customerName?: string | null;
  eventId?: string | null;
  deliveryMethod?: DeliveryMethod;
  deliveryAddress?: string | null;
  deliveryNotes?: string | null;
  deliveryFee?: number;
  discount?: number;
  discountReason?: string | null;
  refundConfirmed?: boolean;
  refundMethod?: PaymentMethod;
  scheduledFor?: string;
  items?: CreateOrderItemInput[];
  reason?: string | null;
};
