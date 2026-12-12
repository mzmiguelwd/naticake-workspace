import type { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import { fromCents, toCents } from '../../shared/money/index.js';
import type { PendingProofDto } from './transfer-payments.types.js';

const pendingProofSelect = {
  id: true,
  amount: true,
  createdAt: true,
  order: {
    select: {
      id: true,
      orderNumber: true,
      isTest: true,
      status: true,
      paymentStatus: true,
      total: true,
      scheduledFor: true,
      deliveryMethod: true,
      customerPhone: true,
      customer: { select: { name: true } },
      payments: { where: { status: 'CONFIRMED' }, select: { amount: true } },
    },
  },
} satisfies Prisma.PaymentSelect;

type PendingProofRow = Prisma.PaymentGetPayload<{ select: typeof pendingProofSelect }>;

function toPendingProof(row: PendingProofRow, canSeePhone: boolean): PendingProofDto {
  const { order } = row;
  const totalCents = toCents(Number(order.total));
  const paidCents = order.payments.reduce((sum, p) => sum + toCents(Number(p.amount)), 0);
  return {
    id: row.id,
    amount: Number(row.amount),
    createdAt: row.createdAt,
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      isTest: order.isTest,
      status: order.status,
      paymentStatus: order.paymentStatus,
      total: fromCents(totalCents),
      balance: fromCents(Math.max(0, totalCents - paidCents)),
      scheduledFor: order.scheduledFor,
      deliveryMethod: order.deliveryMethod,
      customerName: order.customer?.name ?? null,
      customerPhone: canSeePhone ? order.customerPhone : null,
    },
  };
}

/** A WhatsApp order that may still receive a transfer proof. */
const OPEN_FOR_PROOF = {
  source: 'WHATSAPP',
  status: { notIn: ['CANCELLED', 'DELIVERED'] },
  paymentStatus: { not: 'PAID' },
} satisfies Prisma.OrderWhereInput;

/** Orders whose window is running: unpaid, still pending and with no proof in review. */
const AWAITING_PROOF = {
  status: 'PENDING',
  paymentStatus: 'UNPAID',
  paymentDueAt: { not: null },
  payments: { none: { status: 'PENDING' } },
} satisfies Prisma.OrderWhereInput;

const dueSelect = { id: true, orderNumber: true, isTest: true, paymentDueAt: true } as const;

export const transferPaymentsRepository = {
  findOrderForKitchen(orderId: string) {
    return prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, orderNumber: true, status: true, isTest: true },
    });
  },

  /** At most two: the caller only needs to know whether there is exactly one. */
  findOpenOrders(phone: string, isTest: boolean) {
    return prisma.order.findMany({
      where: { customerPhone: phone, isTest, ...OPEN_FOR_PROOF },
      select: { id: true, orderNumber: true },
      orderBy: { createdAt: 'desc' },
      take: 2,
    });
  },

  async listPendingProofs(isTest: boolean, canSeePhone: boolean): Promise<PendingProofDto[]> {
    const rows = await prisma.payment.findMany({
      where: { status: 'PENDING', method: 'BANK_TRANSFER', order: { isTest } },
      select: pendingProofSelect,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map((row) => toPendingProof(row, canSeePhone));
  },

  async findProofKey(paymentId: string, isTest: boolean): Promise<string | null> {
    const payment = await prisma.payment.findFirst({
      where: { id: paymentId, order: { isTest } },
      select: { proofUrl: true },
    });
    return payment?.proofUrl ?? null;
  },

  /** Orders to remind (window past `remindFrom`) and to expire (window over). */
  async findDue(now: Date, remindBefore: Date) {
    const [toRemind, toExpire] = await Promise.all([
      prisma.order.findMany({
        where: {
          ...AWAITING_PROOF,
          paymentReminderSentAt: null,
          paymentDueAt: { gt: now, lte: remindBefore },
        },
        select: dueSelect,
      }),
      prisma.order.findMany({
        where: { ...AWAITING_PROOF, paymentDueAt: { lte: now } },
        select: dueSelect,
      }),
    ]);
    const withDue = <T extends { paymentDueAt: Date | null }>(rows: T[]) =>
      rows.flatMap((row) => (row.paymentDueAt ? [{ ...row, paymentDueAt: row.paymentDueAt }] : []));
    return { toRemind: withDue(toRemind), toExpire: withDue(toExpire) };
  },
};

export type TransferPaymentsRepository = typeof transferPaymentsRepository;
