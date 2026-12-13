import type { Prisma } from '../../../generated/prisma/client.js';
import type { DataScope } from '../../../shared/context/index.js';
import { prisma } from '../../../shared/db/prisma.js';
import { isTransactionConflict } from '../../../shared/db/prisma-errors.js';
import type {
  CancellationContextDto,
  OrderSnapshot,
  OrderStatusTimestampField,
  TransitionCommand,
  TransitionResult,
} from './order-transitions.types.js';

const snapshotSelect = {
  id: true,
  orderNumber: true,
  status: true,
} satisfies Prisma.OrderSelect;

const transitionedSelect = {
  ...snapshotSelect,
  paymentStatus: true,
  isTest: true,
  paidAt: true,
  preparationStartedAt: true,
  readyAt: true,
  deliveredAt: true,
  cancelledAt: true,
} satisfies Prisma.OrderSelect;

/** An order of the other mode is reported as missing. */
export function findOrderForTransition(
  id: string,
  scope: DataScope,
): Promise<OrderSnapshot | null> {
  return prisma.order.findFirst({
    where: { id, isTest: scope.isTest },
    select: snapshotSelect,
  });
}

export async function findCancellationContext(
  orderNumber: number,
  scope: DataScope,
): Promise<CancellationContextDto | null> {
  const order = await prisma.order.findFirst({
    where: { orderNumber, isTest: scope.isTest },
    select: {
      ...snapshotSelect,
      payments: { where: { status: 'CONFIRMED' }, select: { id: true }, take: 1 },
    },
  });
  if (!order) return null;

  const { payments, ...snapshot } = order;

  return { ...snapshot, requiresRefundConfirmation: payments.length > 0 };
}

/** Prisma cannot type a computed timestamp key, so the cast is limited to these columns. */
const timestamp = (field: OrderStatusTimestampField | null, at: Date) =>
  field
    ? ({ [field]: at } as Pick<Prisma.OrderUpdateManyMutationInput, OrderStatusTimestampField>)
    : {};

async function applyTransition(
  tx: Prisma.TransactionClient,
  command: TransitionCommand,
): Promise<TransitionResult> {
  // Only an order still in `from` can move; anything else lost the race.
  const current = await tx.order.findFirst({
    where: { id: command.id, isTest: command.scope.isTest, status: command.from },
    select: { id: true },
  });
  if (!current) return { status: 'state_conflict' };

  const hasConfirmedPayments =
    command.to === 'CANCELLED' &&
    (await tx.payment.count({ where: { orderId: command.id, status: 'CONFIRMED' } })) > 0;
  if (hasConfirmedPayments && !command.refundConfirmed) return { status: 'refund_required' };

  const at = new Date();
  const updated = await tx.order.updateMany({
    where: { id: command.id, isTest: command.scope.isTest, status: command.from },
    data: {
      status: command.to,
      ...(hasConfirmedPayments ? { paymentStatus: 'UNPAID' } : {}),
      ...timestamp(command.timestampField, at),
    },
  });
  if (updated.count === 0) return { status: 'state_conflict' };

  if (hasConfirmedPayments) {
    await tx.payment.updateMany({
      where: { orderId: command.id, status: 'CONFIRMED' },
      data: { status: 'REFUNDED' },
    });
  }

  await tx.orderStatusHistory.create({
    data: {
      orderId: command.id,
      fromStatus: command.from,
      toStatus: command.to,
      reason: command.reason,
      changedById: command.changedById,
      createdAt: at,
    },
  });

  const order = await tx.order.findUniqueOrThrow({
    where: { id: command.id },
    select: transitionedSelect,
  });

  return { status: 'transitioned', order };
}

/**
 * The only place that writes `Order.status`. State, timestamp, refund and history
 * are written in one serializable transaction: a failure in any step rolls everything back.
 */
export async function transitionOrder(command: TransitionCommand): Promise<TransitionResult> {
  try {
    return await prisma.$transaction((tx) => applyTransition(tx, command), {
      isolationLevel: 'Serializable',
    });
  } catch (error) {
    if (isTransactionConflict(error)) return { status: 'state_conflict' };

    throw error;
  }
}

/**
 * Records that the customer was told their READY order is ready / on its way. Only succeeds once
 * and only while the order is READY, so two simultaneous taps send a single message.
 */
export async function claimReadyNotice(orderId: string, scope: DataScope): Promise<Date | null> {
  const now = new Date();
  const { count } = await prisma.order.updateMany({
    where: { id: orderId, isTest: scope.isTest, status: 'READY', readyNotifiedAt: null },
    data: { readyNotifiedAt: now },
  });
  return count === 1 ? now : null;
}

/** Undoes claimReadyNotice when the message could not be sent. */
export async function releaseReadyNotice(orderId: string, scope: DataScope): Promise<void> {
  await prisma.order.updateMany({
    where: { id: orderId, isTest: scope.isTest },
    data: { readyNotifiedAt: null },
  });
}
