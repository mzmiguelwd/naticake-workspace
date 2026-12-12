import type { Prisma } from '../../../generated/prisma/client.js';
import { prisma } from '../../../shared/db/prisma.js';

/** Messages staff can read: tool results are the bot's internal working, never shown. */
const VISIBLE_MESSAGE = { role: { not: 'TOOL' } } satisfies Prisma.ChatMessageWhereInput;
const CONVERSATION_MESSAGE_LIMIT = 100;
const INBOX_LIMIT = 50;

const messageSelect = {
  id: true,
  role: true,
  content: true,
  mediaType: true,
  createdAt: true,
  sentBy: { select: { name: true } },
} satisfies Prisma.ChatMessageSelect;

const sessionSummarySelect = {
  id: true,
  customerPhone: true,
  status: true,
  handoffAt: true,
  lastCustomerMessageAt: true,
  expiresAt: true,
  customer: { select: { name: true } },
  messages: {
    where: VISIBLE_MESSAGE,
    orderBy: { createdAt: 'desc' },
    take: 1,
    select: messageSelect,
  },
} satisfies Prisma.ChatSessionSelect;

export type InboxSessionRow = Prisma.ChatSessionGetPayload<{
  select: typeof sessionSummarySelect;
}>;
export type InboxMessageRow = Prisma.ChatMessageGetPayload<{ select: typeof messageSelect }>;

/** Open conversations only: a session past expiresAt is closed on the next customer message. */
const open = (isTest: boolean, now: Date) => ({ isTest, expiresAt: { gt: now } });

export const inboxRepository = {
  /** HANDOFF: oldest waiting first. ACTIVE (with the bot): most recent first. */
  async listSessions(
    isTest: boolean,
    status: 'HANDOFF' | 'ACTIVE',
    now: Date,
  ): Promise<InboxSessionRow[]> {
    return prisma.chatSession.findMany({
      where: { ...open(isTest, now), status },
      orderBy: status === 'HANDOFF' ? { handoffAt: 'asc' } : { lastCustomerMessageAt: 'desc' },
      take: INBOX_LIMIT,
      select: sessionSummarySelect,
    });
  },

  async countWaiting(isTest: boolean, now: Date): Promise<number> {
    return prisma.chatSession.count({ where: { ...open(isTest, now), status: 'HANDOFF' } });
  },

  async findConversation(sessionId: string, isTest: boolean) {
    const session = await prisma.chatSession.findFirst({
      where: { id: sessionId, isTest },
      select: { ...sessionSummarySelect, context: true, messages: false },
    });
    if (!session) return null;

    const latest = await prisma.chatMessage.findMany({
      where: { sessionId, ...VISIBLE_MESSAGE },
      orderBy: { createdAt: 'desc' },
      take: CONVERSATION_MESSAGE_LIMIT,
      select: messageSelect,
    });
    return { session, messages: latest.reverse() };
  },

  /** ACTIVE → HANDOFF. False when the conversation is not with the bot (or not ours). */
  async take(sessionId: string, isTest: boolean, now: Date): Promise<boolean> {
    const { count } = await prisma.chatSession.updateMany({
      where: { id: sessionId, ...open(isTest, now), status: 'ACTIVE' },
      data: { status: 'HANDOFF', handoffAt: now },
    });
    return count === 1;
  },

  /** Phones (of those given) with a transfer proof waiting for review on an open order. */
  async findPendingTransferPhones(phones: string[], isTest: boolean): Promise<Set<string>> {
    if (phones.length === 0) return new Set();
    const orders = await prisma.order.findMany({
      where: {
        customerPhone: { in: phones },
        isTest,
        source: 'WHATSAPP',
        status: { not: 'CANCELLED' },
        payments: { some: { status: 'PENDING', method: 'BANK_TRANSFER' } },
      },
      select: { customerPhone: true },
      distinct: ['customerPhone'],
    });
    return new Set(orders.flatMap((order) => (order.customerPhone ? [order.customerPhone] : [])));
  },

  /** The open chat of an order's customer that is with a person, if any. */
  async findHandoffForOrder(orderId: string, now: Date) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { customerPhone: true, isTest: true },
    });
    if (!order?.customerPhone) return null;
    return prisma.chatSession.findFirst({
      where: {
        customerPhone: order.customerPhone,
        ...open(order.isTest, now),
        status: 'HANDOFF',
      },
      select: { id: true, customerPhone: true, isTest: true, context: true },
    });
  },

  /** WhatsApp media id of a file the customer sent in this conversation. */
  async findMessageMedia(
    sessionId: string,
    messageId: string,
    isTest: boolean,
  ): Promise<string | null> {
    const message = await prisma.chatMessage.findFirst({
      where: { id: messageId, sessionId, session: { isTest }, mediaId: { not: null } },
      select: { mediaId: true },
    });
    return message?.mediaId ?? null;
  },

  /** HANDOFF → ACTIVE with a clean flow (the cart is kept). */
  async release(
    sessionId: string,
    isTest: boolean,
    context: Prisma.InputJsonValue,
  ): Promise<boolean> {
    const { count } = await prisma.chatSession.updateMany({
      where: { id: sessionId, isTest, status: 'HANDOFF' },
      data: { status: 'ACTIVE', handoffAt: null, context },
    });
    return count === 1;
  },
};
