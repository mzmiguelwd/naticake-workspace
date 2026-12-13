import { type DataScope, getDataScope } from '../../../shared/context/index.js';
import { logger } from '../../../shared/logger/index.js';
import { ORDER_EVENTS, ORDERS_LOG_MESSAGES } from '../orders.constants.js';
import { ordersErrors } from '../orders.errors.js';
import { orderEvents } from '../orders.events.js';
import { resolveTransition } from './order-state-machine.js';
import * as transitionsRepository from './order-transitions.repository.js';
import type {
  OrderSnapshot,
  OrderTransitionDto,
  TransitionOrderInput,
} from './order-transitions.types.js';

/** Runs after the commit. A failing listener must never undo or fail a saved transition. */
function publishEvents(
  input: TransitionOrderInput,
  previous: OrderSnapshot,
  order: OrderTransitionDto,
  reason: string | null,
): void {
  const base = { orderId: order.id, orderNumber: order.orderNumber, isTest: order.isTest };

  try {
    orderEvents.emit(ORDER_EVENTS.statusChanged, {
      ...base,
      from: previous.status,
      to: order.status,
      actor: {
        type: input.actor.type,
        userId: input.actor.type === 'user' ? input.actor.userId : null,
      },
      reason,
      occurredAt: new Date(),
    });

    if (order.status === 'CANCELLED') {
      orderEvents.emit(ORDER_EVENTS.removed, { ...base, status: 'CANCELLED' });
    }
  } catch (error) {
    logger.error({ err: error, orderId: order.id }, ORDERS_LOG_MESSAGES.eventListenerFailed);
  }
}

/** The single entry point to change an order's status. */
export async function transitionOrder(input: TransitionOrderInput): Promise<OrderTransitionDto> {
  const current = await transitionsRepository.findOrderForTransition(input.orderId, input.scope);
  if (!current) throw ordersErrors.orderNotFound();

  const rule = resolveTransition(current.status, input.to, input.actor, input.reason);
  const reason = input.reason?.trim() || null;

  const result = await transitionsRepository.transitionOrder({
    id: input.orderId,
    scope: input.scope,
    from: current.status,
    to: input.to,
    timestampField: rule.timestampField ?? null,
    reason,
    changedById: input.actor.type === 'user' ? input.actor.userId : null,
    refundConfirmed: input.refundConfirmed === true,
  });

  if (result.status === 'state_conflict') throw ordersErrors.stateConflict();
  if (result.status === 'insufficient_payments') throw ordersErrors.insufficientPayments();
  if (result.status === 'refund_required') throw ordersErrors.refundRequired();

  publishEvents(input, current, result.order, reason);

  return result.order;
}

export async function getCancellationContext(orderNumber: number) {
  const context = await transitionsRepository.findCancellationContext(orderNumber, getDataScope());

  if (!context) throw ordersErrors.orderNotFound();

  return context;
}

/**
 * Claims the one "order ready" notice for the customer. Returns the claim time, or null when
 * the notice was already sent (or is being sent) by someone else.
 */
export function claimReadyNotice(orderId: string, scope: DataScope): Promise<Date | null> {
  return transitionsRepository.claimReadyNotice(orderId, scope);
}

/** Gives the claim back when sending the notice failed, so it can be retried. */
export function releaseReadyNotice(orderId: string, scope: DataScope): Promise<void> {
  return transitionsRepository.releaseReadyNotice(orderId, scope);
}
