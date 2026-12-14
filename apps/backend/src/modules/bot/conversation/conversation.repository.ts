import type { Prisma } from '../../../generated/prisma/client.js';
import { prisma } from '../../../shared/db/prisma.js';
import { isUniqueViolation } from '../../../shared/db/prisma-errors.js';
import { withPhoneIdentity } from '../../customers/index.js';
import { BOT_TIMING } from '../bot.constants.js';
import type {
  ChatHistoryMessage,
  ChatSessionSnapshot,
  InboundRecordInput,
  InboundRecordResult,
  OutboundRecordInput,
} from './conversation.types.js';

const OPEN_STATUSES = ['ACTIVE', 'HANDOFF'] as const;
const MAX_SESSION_RETRIES = 2;

const sessionSelect = {
  id: true,
  customerPhone: true,
  isTest: true,
  status: true,
  context: true,
  lastCustomerMessageAt: true,
  expiresAt: true,
  customer: { select: { name: true } },
} satisfies Prisma.ChatSessionSelect;

type SessionRow = Prisma.ChatSessionGetPayload<{ select: typeof sessionSelect }>;

const toSnapshot = ({ customer, ...session }: SessionRow): ChatSessionSnapshot => ({
  ...session,
  customerName: customer.name,
});

/** Finds or creates the customer. Test phones create isTest customers (RF-HT14-5). */
function resolveCustomer(phone: string, profileName: string | null) {
  return withPhoneIdentity(phone, async (identity) => {
    const existing = await identity.find();
    if (existing) {
      return existing.name || !profileName ? existing : identity.assignName(profileName);
    }

    return identity.create(profileName, await identity.isTestPhone());
  });
}

async function recordInTransaction(
  input: InboundRecordInput,
  isTest: boolean,
): Promise<InboundRecordResult> {
  const expiresAt = new Date(input.receivedAt.getTime() + BOT_TIMING.sessionTtlMs);

  return prisma.$transaction(async (tx) => {
    let session = await tx.chatSession.findFirst({
      where: { customerPhone: input.phone, status: { in: [...OPEN_STATUSES] } },
      select: { id: true, status: true, expiresAt: true },
    });

    // The cron that closes stale sessions may not have run yet: close it here too.
    if (session && session.expiresAt <= input.receivedAt) {
      await tx.chatSession.update({
        where: { id: session.id },
        data: { status: 'CLOSED', closedAt: input.receivedAt },
      });
      session = null;
    }

    const isNewSession = session === null;
    const current = session
      ? await tx.chatSession.update({
          where: { id: session.id },
          data: { lastCustomerMessageAt: input.receivedAt, expiresAt },
          select: { id: true, status: true },
        })
      : await tx.chatSession.create({
          data: {
            customerPhone: input.phone,
            isTest,
            lastCustomerMessageAt: input.receivedAt,
            expiresAt,
          },
          select: { id: true, status: true },
        });

    await tx.chatMessage.create({
      data: {
        sessionId: current.id,
        role: 'USER',
        content: input.content,
        waMessageId: input.waMessageId,
        mediaType: input.mediaType,
        mediaId: input.mediaId,
        createdAt: input.receivedAt,
      },
    });

    return {
      status: 'recorded',
      sessionId: current.id,
      isTest,
      sessionStatus: current.status,
      isNewSession,
    };
  });
}

export const botRepository = {
  /**
   * Stores an inbound customer message, reusing the open session (or opening a new one).
   * Meta retries are detected by the unique waMessageId and reported as duplicates (RF-HT14-4).
   */
  async recordInbound(input: InboundRecordInput): Promise<InboundRecordResult> {
    const known = await prisma.chatMessage.findUnique({
      where: { waMessageId: input.waMessageId },
      select: { id: true },
    });
    if (known) return { status: 'duplicate' };

    const customer = await resolveCustomer(input.phone, input.profileName);

    for (let attempt = 0; ; attempt += 1) {
      try {
        return await recordInTransaction(input, customer.isTest);
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;

        // Either the same waMessageId won a race, or two transactions opened a session at once.
        const duplicate = await prisma.chatMessage.findUnique({
          where: { waMessageId: input.waMessageId },
          select: { id: true },
        });
        if (duplicate) return { status: 'duplicate' };
        if (attempt >= MAX_SESSION_RETRIES) throw error;
      }
    }
  },

  async recordOutbound(input: OutboundRecordInput): Promise<void> {
    await prisma.chatMessage.create({
      data: {
        sessionId: input.sessionId,
        role: input.role,
        content: input.content,
        waMessageId: input.waMessageId ?? null,
        toolName: input.toolName ?? null,
        tokensUsed: input.tokensUsed ?? null,
        sentById: input.sentById ?? null,
      },
    });
  },

  async findSession(sessionId: string): Promise<ChatSessionSnapshot | null> {
    const row = await prisma.chatSession.findUnique({
      where: { id: sessionId },
      select: sessionSelect,
    });
    return row ? toSnapshot(row) : null;
  },

  /** Last `limit` messages, oldest first. */
  async findRecentMessages(sessionId: string, limit: number): Promise<ChatHistoryMessage[]> {
    const rows = await prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        role: true,
        content: true,
        toolName: true,
        mediaType: true,
        mediaId: true,
        createdAt: true,
      },
    });
    return rows.reverse();
  },

  async updateContext(sessionId: string, context: Prisma.InputJsonValue): Promise<void> {
    await prisma.chatSession.update({ where: { id: sessionId }, data: { context } });
  },

  /** Where to tell a customer about their order: the conversation that created it. */
  async findOrderConversation(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { chatSession: { select: sessionSelect } },
    });
    return order?.chatSession ? toSnapshot(order.chatSession) : null;
  },

  /** What the manual "ready / on its way" notice checks, within the caller's data scope. */
  async findNoticeOrder(orderId: string, isTest: boolean) {
    return prisma.order.findFirst({
      where: { id: orderId, isTest },
      select: {
        orderNumber: true,
        source: true,
        status: true,
        deliveryMethod: true,
        readyNotifiedAt: true,
      },
    });
  },

  /** A human takes over: the bot stays silent until the session is released (RF-HU27-1). */
  async setHandoff(sessionId: string): Promise<void> {
    await prisma.chatSession.updateMany({
      where: { id: sessionId, status: 'ACTIVE' },
      data: { status: 'HANDOFF', handoffAt: new Date() },
    });
  },

  /**
   * Order of the customer who is writing, never anyone else's (RF-HU25-2): a specific order
   * number, or the most recent non-terminal one.
   */
  /** Orders this customer has placed (cancelled ones do not count): 0 means a first order. */
  countCustomerOrders(phone: string, isTest: boolean): Promise<number> {
    return prisma.order.count({
      where: { customerPhone: phone, isTest, status: { not: 'CANCELLED' } },
    });
  },

  async findCustomerOrder(phone: string, isTest: boolean, orderNumber: number | null) {
    const order = await prisma.order.findFirst({
      where: {
        customerPhone: phone,
        isTest,
        ...(orderNumber === null
          ? { status: { notIn: ['DELIVERED', 'CANCELLED'] } }
          : { orderNumber }),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        orderNumber: true,
        status: true,
        paymentStatus: true,
        scheduledFor: true,
        deliveryMethod: true,
        total: true,
      },
    });

    return order ? { ...order, total: Number(order.total) } : null;
  },
};

export type BotRepository = typeof botRepository;
