import type { z } from 'zod';

import type {
  DeliveryMethod,
  OrderAuditAction,
  OrderSource,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../../generated/prisma/client.js';
import type { DataScope } from '../../shared/context/index.js';
import type { PaginationMetaDto } from '../../shared/http/pagination.js';
import type { PermissionKey } from '../../shared/permissions/permissions.js';
import type {
  cancelOrderSchema,
  listOrdersQuerySchema,
  transitionOrderSchema,
} from './orders.schemas.js';

/** Input types come from the schemas: the schema is the single source of truth. */
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type TransitionOrderBody = z.infer<typeof transitionOrderSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

export type OrderStatusTimestampField =
  'paidAt' | 'preparationStartedAt' | 'readyAt' | 'deliveredAt' | 'cancelledAt';

export type StatusChange = { from: OrderStatus; to: OrderStatus };

/**
 * Who asks for the change. A user is checked against the permission of the transition;
 * the system (for example payment confirmation) only does what its flow declares.
 */
export type OrderTransitionActor =
  | { type: 'user'; userId: string; can: (permission: PermissionKey) => boolean }
  | { type: 'system'; allowedTransitions: readonly StatusChange[] };

export type TransitionRule = StatusChange & {
  permission: PermissionKey;
  timestampField?: OrderStatusTimestampField | null;
};

export type TransitionOrderInput = {
  orderId: string;
  to: OrderStatus;
  actor: OrderTransitionActor;
  /** Which orders the actor may touch: Dev only sees test orders, everyone else real ones. */
  scope: DataScope;
  reason?: string;
  refundConfirmed?: boolean;
};

export type OrderSnapshot = { id: string; orderNumber: number; status: OrderStatus };

export type CancellationContextDto = OrderSnapshot & { requiresRefundConfirmation: boolean };

/** Dates are `Date` here and ISO strings on the wire (JSON has no date type). */
export type OrderTransitionDto = OrderSnapshot & {
  isTest: boolean;
  paidAt: Date | null;
  preparationStartedAt: Date | null;
  readyAt: Date | null;
  deliveredAt: Date | null;
  cancelledAt: Date | null;
};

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

/** Everything the repository needs to write one transition atomically. */
export type TransitionCommand = StatusChange & {
  id: string;
  scope: DataScope;
  timestampField: OrderStatusTimestampField | null;
  reason: string | null;
  changedById: string | null;
  refundConfirmed: boolean;
};

export type TransitionResult =
  | { status: 'transitioned'; order: OrderTransitionDto }
  | { status: 'state_conflict' }
  | { status: 'insufficient_payments' }
  | { status: 'refund_required' };
