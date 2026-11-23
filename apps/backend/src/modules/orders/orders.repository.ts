import type { Prisma } from '../../generated/prisma/client.js';
import type { DataScope } from '../../shared/context/index.js';
import { isTransactionConflict } from '../../shared/db/prisma-errors.js';
import { prisma } from '../../shared/db/prisma.js';
import type {
  CancellationContextDto,
  OrderSnapshot,
  OrderStatusTimestampField,
  TransitionCommand,
  TransitionResult,
} from './orders.types.js';

const snapshotSelect = {
  id: true,
  orderNumber: true,
  status: true,
} satisfies Prisma.OrderSelect;

const transitionedSelect = {
  ...snapshotSelect,
  isTest: true,
  paidAt: true,
  preparationStartedAt: true,
  readyAt: true,
  deliveredAt: true,
  cancelledAt: true,
} satisfies Prisma.OrderSelect;

/** An order of the other mode is reported as missing (RN-06). */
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
  // Only an order still in `from` can move; anything else lost the race (RF-HT11-5).
  const current = await tx.order.findFirst({
    where: { id: command.id, isTest: command.scope.isTest, status: command.from },
    select: { total: true },
  });
  if (!current) return { status: 'state_conflict' };

  if (command.to === 'PAID') {
    const { _sum } = await tx.payment.aggregate({
      where: { orderId: command.id, status: 'CONFIRMED' },
      _sum: { amount: true },
    });
    if (!_sum.amount?.gte(current.total)) return { status: 'insufficient_payments' };
  }

  const hasConfirmedPayments =
    command.to === 'CANCELLED' &&
    (await tx.payment.count({ where: { orderId: command.id, status: 'CONFIRMED' } })) > 0;
  if (hasConfirmedPayments && !command.refundConfirmed) return { status: 'refund_required' };

  const at = new Date();
  const updated = await tx.order.updateMany({
    where: { id: command.id, isTest: command.scope.isTest, status: command.from },
    data: { status: command.to, ...timestamp(command.timestampField, at) },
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
 * The only place that writes `Order.status` (RF-HT11-1). State, timestamp, refund and history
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

/** Sets `paidAt` when an order already in kitchen/delivered finishes paying its balance. */
export async function markOrderPaidAt(id: string, scope: DataScope, paidAt: Date): Promise<Date> {
  await prisma.order.updateMany({
    where: { id, isTest: scope.isTest, paidAt: null },
    data: { paidAt },
  });

  return paidAt;
}
