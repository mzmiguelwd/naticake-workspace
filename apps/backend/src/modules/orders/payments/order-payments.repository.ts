import type { OrderPaymentStatus, Prisma } from '../../../generated/prisma/client.js';
import { prisma } from '../../../shared/db/prisma.js';
import { isTransactionConflict } from '../../../shared/db/prisma-errors.js';
import { fromCents, toCents } from '../../../shared/money/index.js';
import type { RecordOrderPaymentsInput, RecordPaymentsResult } from './order-payments.types.js';

async function applyPayments(
  tx: Prisma.TransactionClient,
  input: RecordOrderPaymentsInput,
): Promise<RecordPaymentsResult> {
  const order = await tx.order.findFirst({
    where: { id: input.orderId, isTest: input.scope.isTest },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentStatus: true,
      isTest: true,
      total: true,
      paidAt: true,
      payments: {
        where: { status: 'CONFIRMED' },
        select: { amount: true },
      },
    },
  });

  if (!order) return { status: 'not_found' };
  if (order.status === 'CANCELLED') return { status: 'cancelled' };

  const totalCents = toCents(Number(order.total));
  const alreadyPaidCents = order.payments.reduce((sum, p) => sum + toCents(Number(p.amount)), 0);
  const remainingCents = totalCents - alreadyPaidCents;

  if (remainingCents <= 0) return { status: 'already_paid' };

  const incomingCents = input.payments.reduce((sum, p) => sum + toCents(p.amount), 0);
  if (incomingCents > remainingCents) return { status: 'exceeds_balance' };

  const newPaidCents = alreadyPaidCents + incomingCents;
  const isNowFullyPaid = newPaidCents >= totalCents;
  const nextPaymentStatus: OrderPaymentStatus = isNowFullyPaid ? 'PAID' : 'PARTIALLY_PAID';
  const now = new Date();
  const nextPaidAt = isNowFullyPaid ? (order.paidAt ?? now) : order.paidAt;

  await tx.payment.createMany({
    data: input.payments.map((p) => ({
      orderId: order.id,
      method: p.method,
      amount: p.amount,
      reference: p.reference ?? null,
      status: 'CONFIRMED',
      confirmedById: input.confirmedById,
      confirmedAt: now,
    })),
  });

  // Payment state only: Order.status changes through the transitions repository.
  await tx.order.update({
    where: { id: order.id },
    data: {
      paymentStatus: nextPaymentStatus,
      ...(isNowFullyPaid && !order.paidAt ? { paidAt: now } : {}),
    },
  });

  return {
    status: 'recorded',
    data: {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: nextPaymentStatus,
      isTest: order.isTest,
      total: fromCents(totalCents),
      paidAmount: fromCents(newPaidCents),
      balance: fromCents(Math.max(0, totalCents - newPaidCents)),
      paidAt: nextPaidAt,
    },
  };
}

export async function recordOrderPayments(
  input: RecordOrderPaymentsInput,
): Promise<RecordPaymentsResult> {
  try {
    return await prisma.$transaction((tx) => applyPayments(tx, input), {
      isolationLevel: 'Serializable',
    });
  } catch (error) {
    if (isTransactionConflict(error)) return { status: 'state_conflict' };
    throw error;
  }
}
