import { randomUUID } from 'node:crypto';

import type { Router } from 'express';
import type { Logger } from 'pino';

import type { Prisma } from '../../generated/prisma/client.js';
import { requestContextStore } from '../../shared/context/index.js';
import { getMenu } from '../catalog/index.js';
import type { OrderCustomerNotifier, OrderPaymentLink } from '../online-payments/index.js';
import { claimReadyNotice, orderCreationService, releaseReadyNotice } from '../orders/index.js';
import { settingsService } from '../settings/index.js';
import type { InboundHandler, WhatsAppMessenger } from '../whatsapp/index.js';
import { BOT_TIMING } from './bot.constants.js';
import { emptyContext, parseContext } from './bot.context.js';
import { createInboundHandler } from './bot.inbound.js';
import { createInboxRouter, createInboxService } from './bot.inbox.js';
import { inboxRepository } from './bot.inbox.repository.js';
import { createOrderNoticeRouter, type SendNoticeResult } from './bot.notifications.js';
import { createLlmProcessor } from './bot.orchestrator.js';
import { createBotOutbound } from './bot.outbound.js';
import { BurstDebouncer, PhoneQueue } from './bot.queue.js';
import { botRepository } from './bot.repository.js';
import type { SessionProcessor } from './bot.types.js';
import { createFlowEngine, type FlowInput, INTERNAL_FLOW_IDS } from './flow/flow.engine.js';
import type { LlmProvider } from './llm/llm.types.js';
import type { ToolDependencies } from './tools/tools.types.js';

export interface BotRuntimeOptions {
  /** Null when WhatsApp is not configured: the runtime ignores inbound messages. */
  messenger: WhatsAppMessenger | null;
  /** Null when no LLM is configured: the bot answers a fixed greeting. */
  llm: LlmProvider | null;
  /** Meta catalog id for the native cart (null: list messages). */
  catalogId?: string | null;
  /** Null when no payment gateway is configured: the bot says the team will send payment info. */
  payments: { createForOrder(orderId: string): Promise<OrderPaymentLink> } | null;
  logger: Logger;
}

export interface BotRuntime {
  handleInbound: InboundHandler;
  /** Tells a customer about their order (payment received, link expired...). */
  notifyOrderCustomer: OrderCustomerNotifier;
  /** POST /order-notices/:id: the operator tells the customer their order is ready / on its way. */
  orderNoticeRouter: Router | null;
  /** /chats: WhatsApp inbox where staff answer conversations handed to a human. */
  inboxRouter: Router | null;
  /** Cancels pending burst timers (graceful shutdown). */
  stop(): void;
}

/** Meta's free-text window: outside it a pre-approved template is required. */
const FREE_TEXT_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Real implementations of what the bot tools need. */
const baseToolDependencies: Omit<ToolDependencies, 'afterOrderCreated'> = {
  async getMenu() {
    const products = await getMenu();
    return products.map((product) => ({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      prepTimeMinutes: product.prepTimeMinutes,
      category: product.category.name,
    }));
  },

  getSchedule: () => settingsService.getSchedule(),

  async createOrder(input, session) {
    // Same service and rules as the POS; only the source and the actor differ (RF-HU23-2).
    const order = await orderCreationService.create(
      {
        customerPhone: session.customerPhone,
        customerName: session.customerName ?? undefined,
        items: input.items,
        deliveryMethod: input.delivery.method,
        deliveryAddress: input.delivery.address ?? undefined,
        deliveryNotes: input.delivery.notes ?? undefined,
        // Delivery is paid to the driver on arrival (third-party apps), never charged here.
        deliveryFee: input.delivery.method === 'DELIVERY' ? 0 : undefined,
        scheduledFor: input.scheduledFor.toISOString(),
      },
      { createdById: null, source: 'WHATSAPP', chatSessionId: session.id },
      { isTest: session.isTest },
    );

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      total: order.total,
      scheduledFor: order.scheduledFor,
      deliveryMethod: order.deliveryMethod,
      deliveryAddress: order.deliveryAddress,
      items: order.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        lineTotal: item.lineTotal,
      })),
    };
  },

  findCustomerOrder: (phone, isTest, orderNumber) =>
    botRepository.findCustomerOrder(phone, isTest, orderNumber),

  requestHuman: (sessionId) => botRepository.setHandoff(sessionId),
};

/** Composition root of the WhatsApp bot. */
export function createBotRuntime({
  messenger,
  llm,
  payments,
  catalogId = null,
  logger,
}: BotRuntimeOptions): BotRuntime {
  if (!messenger) {
    return {
      handleInbound: async () => undefined,
      notifyOrderCustomer: async () => undefined,
      orderNoticeRouter: null,
      inboxRouter: null,
      stop: () => undefined,
    };
  }

  const botLogger = logger.child({ component: 'bot' });
  const queue = new PhoneQueue();
  const outbound = createBotOutbound({ repository: botRepository, messenger, logger: botLogger });

  const toolDependencies: ToolDependencies = {
    ...baseToolDependencies,
    async afterOrderCreated(order) {
      if (!payments) return { paymentUrl: null, expiresAt: null };
      try {
        return await payments.createForOrder(order.id);
      } catch (error) {
        // The order exists; the team can send payment details manually.
        botLogger.error({ err: error, orderId: order.id }, 'Could not create the payment link');
        return { paymentUrl: null, expiresAt: null };
      }
    },
  };

  /** Writes to the order's chat. Outside Meta's 24 h window only a template could be sent. */
  async function sendToOrderConversation(orderId: string, text: string): Promise<SendNoticeResult> {
    const session = await botRepository.findOrderConversation(orderId);
    if (!session) return 'no_conversation';
    if (Date.now() - session.lastCustomerMessageAt.getTime() > FREE_TEXT_WINDOW_MS) {
      return 'outside_window';
    }

    await queue.run(`session:${session.id}`, () =>
      outbound.reply(session, text, { role: 'SYSTEM' }),
    );
    return 'sent';
  }

  const notifyOrderCustomer: OrderCustomerNotifier = async (orderId, text) => {
    if ((await sendToOrderConversation(orderId, text)) === 'outside_window') {
      botLogger.warn({ orderId }, 'Outside the 24 h window: notification needs a Meta template');
    }
  };

  const flowEngine = createFlowEngine({
    outbound,
    catalogId,
    tools: toolDependencies,
    getDeliveryPolicy: async () => (await settingsService.getSettings()).deliveryPolicyText,
    logger: botLogger,
  });

  /** Loads the session, runs the guided flow and saves the context. Not queued: callers are. */
  async function runFlow(sessionId: string, input: FlowInput): Promise<boolean> {
    const session = await botRepository.findSession(sessionId);
    // A human took over (or the session closed): the message is stored, nobody answers.
    if (session?.status !== 'ACTIVE') return true;

    const context = parseContext(session.context);
    const handled = await requestContextStore.run(
      {
        userId: null,
        systemRole: null,
        isTest: session.isTest,
        requestId: `flow-${randomUUID()}`,
        actor: 'system',
      },
      () => flowEngine(session, context, input),
    );
    if (handled) await botRepository.updateContext(sessionId, context);
    return handled;
  }

  const synthetic = (replyId: string): FlowInput => ({
    text: null,
    replyId,
    order: null,
    isNewSession: false,
  });

  // Free text outside the flow: the LLM answers; without an LLM (or if it fails) the flow
  // repeats its options, so the customer is never stuck.
  const processSession: SessionProcessor = llm
    ? createLlmProcessor({
        repository: botRepository,
        outbound,
        provider: llm,
        tools: toolDependencies,
        getSettings: () => settingsService.getSettings(),
        getSchedule: () => settingsService.getSchedule(),
        logger: botLogger,
        onFailure: async (session) => {
          await runFlow(session.id, synthetic(INTERNAL_FLOW_IDS.reprompt));
        },
        afterReply: async (session) => {
          const fresh = await botRepository.findSession(session.id);
          if (fresh && parseContext(fresh.context).flow.step === 'idle') {
            await runFlow(session.id, synthetic(INTERNAL_FLOW_IDS.showMenu));
          }
        },
      })
    : async (sessionId) => {
        await runFlow(sessionId, synthetic(INTERNAL_FLOW_IDS.reprompt));
      };

  const debouncer = new BurstDebouncer(BOT_TIMING.burstDebounceMs, (sessionId) => {
    void queue
      .run(`session:${sessionId}`, () => processSession(sessionId))
      .catch((error: unknown) => {
        botLogger.error({ err: error, sessionId }, 'Bot failed to process session');
      });
  });

  const handleInbound = createInboundHandler({
    repository: botRepository,
    outbound,
    queue,
    debouncer,
    guided: (sessionId, input) =>
      queue.run(`session:${sessionId}`, () => runFlow(sessionId, input)),
    isBotEnabled: async () => (await settingsService.getSettings()).botEnabled,
    logger: botLogger,
  });

  const orderNoticeRouter = createOrderNoticeRouter({
    findOrder: (orderId, isTest) => botRepository.findNoticeOrder(orderId, isTest),
    claim: (orderId, isTest) => claimReadyNotice(orderId, { isTest }),
    release: (orderId, isTest) => releaseReadyNotice(orderId, { isTest }),
    send: sendToOrderConversation,
  });

  const inboxService = createInboxService({
    listSessions: (isTest, status, now) => inboxRepository.listSessions(isTest, status, now),
    countWaiting: (isTest, now) => inboxRepository.countWaiting(isTest, now),
    findConversation: (sessionId, isTest) => inboxRepository.findConversation(sessionId, isTest),
    take: (sessionId, isTest, now) => inboxRepository.take(sessionId, isTest, now),
    release: (sessionId, isTest, context) =>
      inboxRepository.release(sessionId, isTest, context as Prisma.InputJsonValue),
    // Same queue as the bot, so a staff reply never interleaves with a bot answer.
    send: (session, text, sentById) =>
      queue.run(`session:${session.id}`, () =>
        outbound.reply(session, text, sentById ? { sentById } : { role: 'SYSTEM' }),
      ),
    resetFlow: (raw) => ({ ...parseContext(raw), flow: emptyContext().flow, needsHuman: false }),
  });

  return {
    handleInbound,
    notifyOrderCustomer,
    orderNoticeRouter,
    inboxRouter: createInboxRouter(inboxService),
    stop: () => debouncer.clear(),
  };
}
