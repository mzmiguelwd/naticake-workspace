import type { z } from 'zod';

import type { OrderStatus } from '../../../generated/prisma/client.js';
import type { DataScope } from '../../../shared/context/index.js';
import type { PermissionKey } from '../../../shared/permissions/permissions.js';
import type { cancelOrderSchema, transitionOrderSchema } from '../orders.schemas.js';

/** Input types come from the schemas: the schema is the single source of truth. */
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type TransitionOrderBody = z.infer<typeof transitionOrderSchema>;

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
