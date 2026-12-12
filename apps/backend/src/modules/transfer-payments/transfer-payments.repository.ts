import type { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import { fromCents, toCents } from '../../shared/money/index.js';
import type { TransferOrderDto } from './transfer-payments.types.js';

/** A WhatsApp order that may still be paid by transfer. */
const OPEN_FOR_TRANSFER = {
  source: 'WHATSAPP',
  status: { notIn: ['CANCELLED', 'DELIVERED'] },
  paymentStatus: { not: 'PAID' },
} satisfies Prisma.OrderWhereInput;

const PENDING_TRANSFER = { status: 'PENDING', method: 'BANK_TRANSFER' } as const;

/** Orders whose window is running: unpaid, still pending and with no proof in review. */
const AWAITING_PROOF = {
  status: 'PENDING',
  paymentStatus: 'UNPAID',
  payments: { none: PENDING_TRANSFER },
} satisfies Prisma.OrderWhereInput;

const transferOrderSelect = {
  id: true,
  orderNumber: true,
  isTest: true,
  paymentStatus: true,
  total: true,
  scheduledFor: true,
  deliveryMethod: true,
  paymentDueAt: true,
  payments: {
    where: { OR: [{ status: 'CONFIRMED' }, PENDING_TRANSFER] },
    select: { id: true, status: true, amount: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  },
} satisfies Prisma.OrderSelect;

type TransferOrderRow = Prisma.OrderGetPayload<{ select: typeof transferOrderSelect }>;

function toTransferOrder(row: TransferOrderRow): TransferOrderDto {
  const totalCents = toCents(Number(row.total));
  const paidCents = row.payments
    .filter((payment) => payment.status === 'CONFIRMED')
    .reduce((sum, payment) => sum + toCents(Number(payment.amount)), 0);
  return {
    orderId: row.id,
    orderNumber: row.orderNumber,
    isTest: row.isTest,
    paymentStatus: row.paymentStatus,
    total: fromCents(totalCents),
    balance: fromCents(Math.max(0, totalCents - paidCents)),
    scheduledFor: row.scheduledFor,
    deliveryMethod: row.deliveryMethod,
    paymentDueAt: row.paymentDueAt,
    proofs: row.payments
      .filter((payment) => payment.status === 'PENDING')
      .map((payment) => ({
        paymentId: payment.id,
        amount: Number(payment.amount),
        createdAt: payment.createdAt,
      })),
  };
}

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
      where: { customerPhone: phone, isTest, ...OPEN_FOR_TRANSFER },
      select: { id: true, orderNumber: true },
      orderBy: { createdAt: 'desc' },
      take: 2,
    });
  },

  /** The open WhatsApp orders of a chat's customer, oldest delivery first. Null: no such chat. */
  async listForSession(sessionId: string, isTest: boolean): Promise<TransferOrderDto[] | null> {
    const session = await prisma.chatSession.findFirst({
      where: { id: sessionId, isTest },
      select: { customerPhone: true },
    });
    if (!session) return null;
    const rows = await prisma.order.findMany({
      where: { customerPhone: session.customerPhone, isTest, ...OPEN_FOR_TRANSFER },
      select: transferOrderSelect,
      orderBy: [{ scheduledFor: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map(toTransferOrder);
  },

  async findProofMediaId(paymentId: string, isTest: boolean): Promise<string | null> {
    const payment = await prisma.payment.findFirst({
      where: { id: paymentId, method: 'BANK_TRANSFER', order: { isTest } },
      select: { proofMediaId: true },
    });
    return payment?.proofMediaId ?? null;
  },

  /** Orders to remind (due before `remindBefore`) and to expire (window over). */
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
