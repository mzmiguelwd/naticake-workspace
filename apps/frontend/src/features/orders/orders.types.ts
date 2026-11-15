export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'IN_PREPARATION'
  | 'READY'
  | 'DELIVERED'
  | 'CANCELLED';

export type DeliveryMethod = 'PICKUP' | 'DELIVERY';

export interface OrdersFilters {
  page: number;
  status?: OrderStatus[];
  deliveryMethod?: DeliveryMethod;
  scheduledFrom?: string;
  scheduledTo?: string;
  search?: string;
}

export interface OrderListItem {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  deliveryMethod: DeliveryMethod;
  scheduledFor: string;
  createdAt: string;
  readyAt: string | null;
  readyNotifiedAt: string | null;
  customer: {
    phone: string;
    name: string | null;
  };
  subtotal?: number;
  total?: number;
  deliveryFee?: number;
}

export interface OrdersPage {
  items: OrderListItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface OrderDetail extends OrderListItem {
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    quantity: number;
    unitPrice?: number;
    lineTotal?: number;
  }>;
  statusHistory: Array<{
    id: string;
    fromStatus: OrderStatus | null;
    toStatus: OrderStatus;
    reason: string | null;
    createdAt: string;
    changedBy: { id: string; name: string } | null;
  }>;
  payments?: Array<{
    id: string;
    method: string;
    status: string;
    amount: number;
    reference: string | null;
    createdAt: string;
    confirmedAt: string | null;
    confirmedBy: { id: string; name: string } | null;
  }>;
}
