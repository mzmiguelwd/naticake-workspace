import type { z } from 'zod';

import type { DeliveryMethod, OrderStatus } from '../../generated/prisma/client.js';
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
 * the system (for example payment confirmation) only does what its flow declares (RF-HT11-7).
 */
export type OrderTransitionActor =
  | { type: 'user'; userId: string; can: (permission: PermissionKey) => boolean }
  | { type: 'system'; allowedTransitions: readonly StatusChange[] };

export type TransitionRule = StatusChange & {
  permission: PermissionKey;
  timestampField: OrderStatusTimestampField;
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
  customerPhone: string;
  customerName: string | null;
  status: OrderStatus;
  isTest: boolean;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  scheduledFor: Date;
  createdAt: Date;
  readyAt: Date | null;
  deliveredAt: Date | null;
  readyNotifiedAt: Date | null;
  items: { id: string; productId: string; name: string; quantity: number }[];
  subtotal?: number;
  total?: number;
  deliveryFee?: number;
};

export type PaginatedOrdersDto = { data: OrderListItemDto[]; pagination: PaginationMetaDto };

/** Everything the repository needs to write one transition atomically. */
export type TransitionCommand = StatusChange & {
  id: string;
  scope: DataScope;
  timestampField: OrderStatusTimestampField;
  reason: string | null;
  changedById: string | null;
  refundConfirmed: boolean;
};

export type TransitionResult =
  | { status: 'transitioned'; order: OrderTransitionDto }
  | { status: 'state_conflict' }
  | { status: 'insufficient_payments' }
  | { status: 'refund_required' };
