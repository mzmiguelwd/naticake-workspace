import type { DeliveryMethod, OrderStatus } from './orders.constants.js';

export interface OrderListRecord {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  deliveryMethod: DeliveryMethod;
  scheduledFor: Date;
  createdAt: Date;
  readyAt: Date | null;
  readyNotifiedAt: Date | null;
  subtotal: number | { toString(): string };
  total: number | { toString(): string };
  deliveryFee: number | { toString(): string };
  customer: {
    phone: string;
    name: string | null;
  };
}

export interface OrderDetailRecord {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  deliveryMethod: DeliveryMethod;
  scheduledFor: Date;
  createdAt: Date;
  readyAt: Date | null;
  readyNotifiedAt: Date | null;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  customer: {
    phone: string;
    name: string | null;
  };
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
    createdAt: Date;
    changedBy: { id: string; name: string } | null;
  }>;
  subtotal?: number;
  total?: number;
  deliveryFee?: number;
  payments?: Array<{
    id: string;
    method: string;
    status: string;
    amount: number;
    reference: string | null;
    createdAt: Date;
    confirmedAt: Date | null;
    confirmedBy: { id: string; name: string } | null;
  }>;
}

export interface ListOrdersQuery {
  statuses?: OrderStatus[];
  deliveryMethod?: DeliveryMethod;
  scheduledFrom?: Date;
  scheduledTo?: Date;
  search?: string;
  page: number;
}

export interface ListOrdersRepositoryInput {
  statuses?: OrderStatus[];
  deliveryMethod?: DeliveryMethod;
  scheduledFrom?: Date;
  scheduledTo?: Date;
  search?: string;
  isTest: boolean;
  skip: number;
  take: number;
}

export interface OrdersRepository {
  listOrders(
    input: ListOrdersRepositoryInput,
  ): Promise<{ items: OrderListRecord[]; total: number }>;
  findOrderById(
    id: string,
    isTest: boolean,
    includeFinancials: boolean,
  ): Promise<OrderDetailRecord | null>;
}

export interface OrdersService {
  listOrders(
    input: unknown,
    canViewFinancials: boolean,
  ): Promise<{
    items: Array<
      Omit<OrderListRecord, 'subtotal' | 'total' | 'deliveryFee'> & {
        subtotal?: number;
        total?: number;
        deliveryFee?: number;
      }
    >;
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  }>;
  getOrderDetail(id: unknown, canViewFinancials: boolean): Promise<OrderDetailRecord>;
}
