import type {
  DeliveryMethod,
  OrderPaymentStatus,
  OrderSource,
  OrderStatus,
  PaymentMethod,
} from '../../../generated/prisma/client.js';
import type { DataScope } from '../../../shared/context/index.js';

export type { OrderSource, PaymentMethod };

export type OrderCreationActor = {
  createdById: string | null;
  source: OrderSource;
};

export type OrderableProduct = {
  id: string;
  name: string;
  price: number;
  prepTimeMinutes: number;
  isActive: boolean;
};

export type NewOrderItem = {
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type NewOrder = {
  customerPhone: string | null;
  customerName: string | null;
  eventId: string | null;
  createdById: string | null;
  source: OrderSource;
  scope: DataScope;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  deliveryFee: number;
  scheduledFor: Date;
  subtotal: number;
  discount: number;
  discountReason: string | null;
  total: number;
  isBulkEntry?: boolean;
  items: NewOrderItem[];
  initialPayments?: { method: PaymentMethod; amount: number }[];
  initialStatus: 'PENDING' | 'DELIVERED';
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
  source: OrderSource;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  deliveryFee: number;
  scheduledFor: Date;
  subtotal: number;
  total: number;
  createdAt: Date;
  items: CreatedOrderItem[];
};

export interface OrderCreationRepository {
  findProductsByIds(ids: string[]): Promise<OrderableProduct[]>;
  findEventById(id: string): Promise<{ id: string; status: 'ACTIVE' | 'CLOSED' } | null>;
  createOrder(order: NewOrder): Promise<CreatedOrder>;
}
