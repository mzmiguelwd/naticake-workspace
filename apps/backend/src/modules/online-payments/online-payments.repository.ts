import { prisma } from '../../shared/db/prisma.js';

export interface StoredPaymentLink {
  id: string;
  orderId: string;
  providerLinkId: string;
  amount: number;
  status: 'ACTIVE' | 'PAID' | 'EXPIRED' | 'CANCELLED';
  expiresAt: Date;
  isTest: boolean;
}

const linkSelect = {
  id: true,
  orderId: true,
  providerLinkId: true,
  amount: true,
  status: true,
  expiresAt: true,
  isTest: true,
} as const;

const toStored = <T extends { amount: unknown }>(row: T) => ({
  ...row,
  amount: Number(row.amount),
});

export const onlinePaymentsRepository = {
  async findOrderForPayment(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        orderNumber: true,
        total: true,
        isTest: true,
        status: true,
        paymentStatus: true,
      },
    });
    return order ? { ...order, total: Number(order.total) } : null;
  },

  async createLink(input: {
    orderId: string;
    provider: string;
    providerLinkId: string;
    url: string;
    amount: number;
    expiresAt: Date;
    isTest: boolean;
  }): Promise<StoredPaymentLink> {
    // A previous unpaid link for the same order is replaced (one ACTIVE link per order).
    return prisma.$transaction(async (tx) => {
      await tx.paymentLink.updateMany({
        where: { orderId: input.orderId, status: 'ACTIVE' },
        data: { status: 'CANCELLED' },
      });
      return toStored(await tx.paymentLink.create({ data: input, select: linkSelect }));
    });
  },

  async findByProviderLinkId(providerLinkId: string): Promise<StoredPaymentLink | null> {
    const row = await prisma.paymentLink.findUnique({
      where: { providerLinkId },
      select: linkSelect,
    });
    return row ? toStored(row) : null;
  },

  /** Idempotent: only an ACTIVE or EXPIRED link moves to PAID. */
  async markPaid(linkId: string, providerTransactionId: string, paidAt: Date): Promise<void> {
    await prisma.paymentLink.updateMany({
      where: { id: linkId, status: { in: ['ACTIVE', 'EXPIRED'] } },
      data: { status: 'PAID', providerTransactionId, paidAt },
    });
  },

  /** Marks overdue links EXPIRED and returns them (each one is claimed exactly once). */
  async expireDue(now: Date): Promise<StoredPaymentLink[]> {
    const due = await prisma.paymentLink.findMany({
      where: { status: 'ACTIVE', expiresAt: { lte: now } },
      select: linkSelect,
      take: 50,
    });

    const expired: StoredPaymentLink[] = [];
    for (const link of due) {
      const claimed = await prisma.paymentLink.updateMany({
        where: { id: link.id, status: 'ACTIVE' },
        data: { status: 'EXPIRED' },
      });
      if (claimed.count === 1) expired.push(toStored(link));
    }
    return expired;
  },
};

export type OnlinePaymentsRepository = typeof onlinePaymentsRepository;
