import type { OrderStatus } from '../../generated/prisma/client.js';
import { getDataScope } from '../../shared/context/index.js';
import { logger } from '../../shared/logger/index.js';
import { resolveTransition } from './order-state-machine.js';
import {
  ORDER_EVENTS,
  ORDERS_LOG_MESSAGES,
  STATUSES_WITHOUT_FINANCIALS,
} from './orders.constants.js';
import { ordersErrors } from './orders.errors.js';
import { orderEvents } from './orders.events.js';
import * as ordersRepository from './orders.repository.js';
import type {
  ListOrdersQuery,
  OrderSnapshot,
  OrderTransitionDto,
  TransitionOrderInput,
} from './orders.types.js';
import * as ordersDetailRepository from './queries/order-detail.repository.js';
import * as ordersListRepository from './queries/order-list.repository.js';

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

/** The single entry point to change an order's status (RF-HT11-1). */
export async function transitionOrder(input: TransitionOrderInput): Promise<OrderTransitionDto> {
  const current = await ordersRepository.findOrderForTransition(input.orderId, input.scope);
  if (!current) throw ordersErrors.orderNotFound();

  const rule = resolveTransition(current.status, input.to, input.actor, input.reason);
  const reason = input.reason?.trim() || null;

  const result = await ordersRepository.transitionOrder({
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

/** Without financial access only the statuses of adjustment A-7 can be requested. */
function visibleStatuses(
  requested: OrderStatus[] | undefined,
  includeFinancials: boolean,
): OrderStatus[] | undefined {
  if (includeFinancials) return requested;
  if (requested === undefined) return [...STATUSES_WITHOUT_FINANCIALS];

  return requested.filter((status) => STATUSES_WITHOUT_FINANCIALS.includes(status));
}

export function listOrders({ status, ...filters }: ListOrdersQuery, includeFinancials: boolean) {
  return ordersListRepository.findOrders(
    { ...filters, statuses: visibleStatuses(status, includeFinancials) },
    getDataScope(),
    includeFinancials,
  );
}

/** 404 also for an order of the other mode or one the caller may not see (RF-HU11-4). */
export async function getOrderDetail(id: string, includeFinancials: boolean) {
  const order = await ordersDetailRepository.findOrderDetail(
    id,
    getDataScope(),
    includeFinancials,
    visibleStatuses(undefined, includeFinancials),
  );

  if (!order) throw ordersErrors.orderNotFound();

  return order;
}

export async function getCancellationContext(orderNumber: number) {
  const context = await ordersRepository.findCancellationContext(orderNumber, getDataScope());

  if (!context) throw ordersErrors.orderNotFound();

  return context;
}
