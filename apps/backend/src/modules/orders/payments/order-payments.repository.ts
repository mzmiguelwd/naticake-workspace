import type { OrderStatus, Prisma } from '../../../generated/prisma/client.js';
import { isTransactionConflict } from '../../../shared/db/prisma-errors.js';
import { prisma } from '../../../shared/db/prisma.js';
import type { RecordOrderPaymentsInput, RecordPaymentsResult } from './order-payments.types.js';

const toCents = (value: number): number => Math.round(value * 100);
const fromCents = (cents: number): number => cents / 100;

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
  const now = new Date();

  let nextStatus: OrderStatus = order.status;
  if (order.status === 'PENDING_PAYMENT' || order.status === 'PARTIALLY_PAID') {
    nextStatus = isNowFullyPaid ? 'PAID' : 'PARTIALLY_PAID';
  }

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

  return {
    status: 'recorded',
    data: {
      id: order.id,
      orderNumber: order.orderNumber,
      previousStatus: order.status,
      status: nextStatus,
      isTest: order.isTest,
      total: fromCents(totalCents),
      paidAmount: fromCents(newPaidCents),
      balance: fromCents(Math.max(0, totalCents - newPaidCents)),
      paidAt: order.paidAt,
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
