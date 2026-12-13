import type { z } from 'zod';

import type {
  DeliveryMethod,
  OrderAuditAction,
  OrderSource,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../../../generated/prisma/client.js';
import type { PaginationMetaDto } from '../../../shared/http/pagination.js';
import type { listOrdersQuerySchema } from '../orders.schemas.js';

/** Input type comes from the schema: the schema is the single source of truth. */
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

/** `subtotal`, `total` and `deliveryFee` are present only with `orders:view_financials`. */
export type OrderListItemDto = {
  id: string;
  orderNumber: number;
  eventId: string | null;
  customerPhone: string | null;
  customerName: string | null;
  status: OrderStatus;
  isTest: boolean;
  isBulkEntry: boolean;
  /** WHATSAPP orders can be told they are ready / on their way (POST /order-notices/:id). */
  source: OrderSource;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  scheduledFor: Date;
  createdAt: Date;
  readyAt: Date | null;
  deliveredAt: Date | null;
  readyNotifiedAt: Date | null;
  items: { id: string; productId: string; name: string; quantity: number }[];
  combos: { id: string; comboId: string | null; comboName: string; quantity: number }[];
  subtotal?: number;
  total?: number;
  deliveryFee?: number;
  paidAmount?: number;
};

export type PaginatedOrdersDto = { data: OrderListItemDto[]; pagination: PaginationMetaDto };

export type OrderStatusChangeDto = {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  reason: string | null;
  createdAt: Date;
  /** `null` when the system (not a person) made the change. */
  changedBy: { id: string; name: string } | null;
};

export type OrderPaymentDto = {
  id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  reference: string | null;
  createdAt: Date;
  confirmedAt: Date | null;
  confirmedBy: { id: string; name: string } | null;
};

/** `unitPrice` and `lineTotal` are present only with `orders:view_financials`. */
export type OrderDetailItemDto = {
  id: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice?: number;
  lineTotal?: number;
};

/** `unitDiscount` and `totalDiscount` are present only with `orders:view_financials`. */
export type OrderDetailComboDto = {
  id: string;
  comboId: string | null;
  comboName: string;
  quantity: number;
  unitDiscount?: number;
  totalDiscount?: number;
};

/** Amounts and `payments` are present only with `orders:view_financials`. */
export type OrderDetailDto = Omit<OrderListItemDto, 'items' | 'combos'> & {
  items: OrderDetailItemDto[];
  combos: OrderDetailComboDto[];
  statusHistory: OrderStatusChangeDto[];
  payments?: OrderPaymentDto[];
  discount?: number;
  discountReason?: string | null;
  auditLogs: OrderAuditLogDto[];
};

export type OrderAuditLogDto = {
  id: string;
  action: OrderAuditAction;
  reason: string | null;
  changes: Record<string, { from: unknown; to: unknown }>;
  createdAt: Date;
  changedBy: { id: string; name: string } | null;
};
