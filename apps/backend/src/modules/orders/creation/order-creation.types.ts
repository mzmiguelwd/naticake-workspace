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
  /** WhatsApp conversation that created the order (bot only). */
  chatSessionId?: string | null;
};

export type OrderableProduct = {
  id: string;
  name: string;
  price: number;
  prepTimeMinutes: number;
  isActive: boolean;
  /** false: sold only at the store, so a WhatsApp order may not include it. */
  availableOnWhatsApp: boolean;
};

export type OrderableCombo = {
  id: string;
  name: string;
  discountAmount: number;
  isActive: boolean;
};

export type NewOrderItem = {
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type NewOrderCombo = {
  comboId: string;
  comboName: string;
  quantity: number;
  unitDiscount: number;
  totalDiscount: number;
};

export type NewOrder = {
  customerPhone: string | null;
  customerName: string | null;
  eventId: string | null;
  createdById: string | null;
  source: OrderSource;
  chatSessionId?: string | null;
  scope: DataScope;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  deliveryFee: number;
  scheduledFor: Date;
  subtotal: number;
  discount: number;
  recordedAt?: Date | null;
  discounts: Array<{ reason: string; amount: number }>;
  discountReason: string | null;
  total: number;
  isBulkEntry?: boolean;
  items: NewOrderItem[];
  combos: NewOrderCombo[];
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

export type CreatedOrderCombo = {
  id: string;
  comboId: string | null;
  comboName: string;
  quantity: number;
  unitDiscount: number;
  totalDiscount: number;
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
  combos: CreatedOrderCombo[];
};

export interface OrderCreationRepository {
  findProductsByIds(ids: string[]): Promise<OrderableProduct[]>;
  findCombosByIds(ids: string[]): Promise<OrderableCombo[]>;
  findEventById(id: string): Promise<{ id: string; status: 'ACTIVE' | 'CLOSED' } | null>;
  createOrder(order: NewOrder): Promise<CreatedOrder>;
}
