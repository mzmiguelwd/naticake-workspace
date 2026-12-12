import type { OrderPaymentStatus, Prisma } from '../../../generated/prisma/client.js';
import { prisma } from '../../../shared/db/prisma.js';
import { isTransactionConflict } from '../../../shared/db/prisma-errors.js';
import { fromCents, toCents } from '../../../shared/money/index.js';
import type {
  ConfirmTransferInput,
  ConfirmTransferResult,
  RecordOrderPaymentsInput,
  RecordPaymentsResult,
  RejectTransferInput,
  RejectTransferResult,
  SubmitTransferProofInput,
  SubmitTransferProofResult,
} from './order-payments.types.js';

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

// --- Transfer payments (WhatsApp orders paid by bank transfer, verified by staff) ---

const serializable = { isolationLevel: 'Serializable' } as const;
const PENDING_TRANSFER = { status: 'PENDING', method: 'BANK_TRANSFER' } as const;

/** Balance of the order in cents, counting confirmed payments only. */
async function findPayableOrder(tx: Prisma.TransactionClient, orderId: string, isTest: boolean) {
  const order = await tx.order.findFirst({
    where: { id: orderId, isTest },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      total: true,
      paidAt: true,
      payments: { where: { status: 'CONFIRMED' }, select: { amount: true } },
    },
  });
  if (!order) return null;
  const totalCents = toCents(Number(order.total));
  const paidCents = order.payments.reduce((sum, p) => sum + toCents(Number(p.amount)), 0);
  return { ...order, totalCents, paidCents, balanceCents: totalCents - paidCents };
}

/** Records the customer's proof as a PENDING transfer for the balance: it counts once confirmed. */
export async function submitTransferProof(
  input: SubmitTransferProofInput,
): Promise<SubmitTransferProofResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const order = await findPayableOrder(tx, input.orderId, input.scope.isTest);
      if (!order) return { status: 'not_found' };
      if (order.status === 'CANCELLED') return { status: 'cancelled' };
      if (order.balanceCents <= 0) return { status: 'already_paid' };

      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          ...PENDING_TRANSFER,
          amount: fromCents(order.balanceCents),
          proofMediaId: input.proofMediaId,
        },
        select: { id: true },
      });

      return {
        status: 'submitted',
        paymentId: payment.id,
        orderNumber: order.orderNumber,
        amount: fromCents(order.balanceCents),
      };
    }, serializable);
  } catch (error) {
    if (isTransactionConflict(error)) return { status: 'state_conflict' };
    throw error;
  }
}

/**
 * Staff saw the money in the bank. The latest proof waiting for the order becomes the confirmed
 * payment (with the amount actually received); without one, a confirmed transfer is recorded.
 * A full payment rejects any other proof still waiting for the order as a duplicate.
 */
export async function confirmOrderTransfer(
  input: ConfirmTransferInput,
): Promise<ConfirmTransferResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const order = await findPayableOrder(tx, input.orderId, input.scope.isTest);
      if (!order) return { status: 'not_found' };
      if (order.status === 'CANCELLED') return { status: 'cancelled' };
      if (order.balanceCents <= 0) return { status: 'already_paid' };
      const amountCents = toCents(input.amount);
      if (amountCents > order.balanceCents) return { status: 'exceeds_balance' };

      const now = new Date();
      const confirmed = {
        status: 'CONFIRMED',
        amount: input.amount,
        reference: input.reference ?? null,
        confirmedById: input.reviewedById,
        confirmedAt: now,
      } as const;
      const proof = await tx.payment.findFirst({
        where: { orderId: order.id, ...PENDING_TRANSFER },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      });
      if (proof) {
        await tx.payment.update({ where: { id: proof.id }, data: confirmed });
      } else {
        await tx.payment.create({
          data: { orderId: order.id, method: 'BANK_TRANSFER', ...confirmed },
        });
      }

      const paidCents = order.paidCents + amountCents;
      const isFullyPaid = paidCents >= order.totalCents;
      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: isFullyPaid ? 'PAID' : 'PARTIALLY_PAID',
          ...(isFullyPaid && !order.paidAt ? { paidAt: now } : {}),
        },
      });
      if (isFullyPaid) {
        await tx.payment.updateMany({
          where: { orderId: order.id, ...PENDING_TRANSFER },
          data: { status: 'REJECTED', rejectionReason: input.duplicateReason },
        });
      }

      return {
        status: 'confirmed',
        orderId: order.id,
        orderNumber: order.orderNumber,
        isFullyPaid,
        balance: fromCents(Math.max(0, order.totalCents - paidCents)),
      };
    }, serializable);
  } catch (error) {
    if (isTransactionConflict(error)) return { status: 'state_conflict' };
    throw error;
  }
}

/** The money is not there (or the proof is wrong): the customer gets a fresh window. */
export async function rejectTransferProof(
  input: RejectTransferInput,
): Promise<RejectTransferResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findFirst({
        where: {
          id: input.paymentId,
          method: 'BANK_TRANSFER',
          order: { isTest: input.scope.isTest },
        },
        select: {
          id: true,
          status: true,
          order: { select: { id: true, orderNumber: true, status: true, paymentStatus: true } },
        },
      });
      if (!payment) return { status: 'not_found' };
      if (payment.status !== 'PENDING') return { status: 'already_reviewed' };

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'REJECTED', rejectionReason: input.reason },
      });
      const { order } = payment;
      if (order.status !== 'CANCELLED' && order.paymentStatus !== 'PAID') {
        await tx.order.update({
          where: { id: order.id },
          data: { paymentDueAt: input.newDueAt, paymentReminderSentAt: null },
        });
      }
      return { status: 'rejected', orderId: order.id, orderNumber: order.orderNumber };
    }, serializable);
  } catch (error) {
    if (isTransactionConflict(error)) return { status: 'state_conflict' };
    throw error;
  }
}

/** Starts the window to send the proof (a new window also allows a new reminder). */
export async function setPaymentDue(orderId: string, dueAt: Date, isTest: boolean) {
  await prisma.order.updateMany({
    where: { id: orderId, isTest },
    data: { paymentDueAt: dueAt, paymentReminderSentAt: null },
  });
}

/** Claims the one reminder of an order: true for exactly one caller. */
export async function claimPaymentReminder(orderId: string, isTest: boolean, now: Date) {
  const { count } = await prisma.order.updateMany({
    where: { id: orderId, isTest, paymentReminderSentAt: null },
    data: { paymentReminderSentAt: now },
  });
  return count === 1;
}
