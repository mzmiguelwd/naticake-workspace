import { randomUUID } from 'node:crypto';

import type { Router } from 'express';
import type { Logger } from 'pino';

import type { Prisma } from '../../generated/prisma/client.js';
import { requestContextStore } from '../../shared/context/index.js';
import { setCustomerNameFromChat } from '../customers/index.js';
import type { OrderCustomerNotifier } from '../online-payments/index.js';
import { claimReadyNotice, releaseReadyNotice } from '../orders/index.js';
import { settingsService } from '../settings/index.js';
import type { InboundHandler, WhatsAppMessenger } from '../whatsapp/index.js';
import { BOT_TIMING } from './bot.constants.js';
import { emptyContext, parseContext } from './conversation/conversation.context.js';
import { createInboundHandler } from './conversation/conversation.inbound.js';
import { createBotOutbound } from './conversation/conversation.outbound.js';
import { BurstDebouncer, PhoneQueue } from './conversation/conversation.queue.js';
import { botRepository } from './conversation/conversation.repository.js';
import type { SessionProcessor } from './conversation/conversation.types.js';
import { INTERNAL_FLOW_IDS } from './flow/flow.constants.js';
import { createFlowEngine } from './flow/flow.engine.js';
import type { FlowInput } from './flow/flow.types.js';
import { createInboxController } from './inbox/inbox.controller.js';
import { inboxRepository } from './inbox/inbox.repository.js';
import { createInboxRouter } from './inbox/inbox.routes.js';
import { createInboxService } from './inbox/inbox.service.js';
import { createLlmProcessor } from './llm/llm.orchestrator.js';
import type { LlmProvider } from './llm/llm.types.js';
import { createNoticesController } from './notices/notices.controller.js';
import { createOrderNoticeRouter } from './notices/notices.routes.js';
import { createOrderConversationSender } from './notices/notices.sender.js';
import { baseToolDependencies } from './tools/tool-dependencies.js';
import type { ToolDependencies } from './tools/tools.types.js';

/** How a new WhatsApp order gets paid; server.ts picks the payment link or a bank transfer. */
export type BotPaymentStart =
  | { kind: 'link'; paymentUrl: string; expiresAt: Date }
  | { kind: 'transfer'; instructions: string; dueAt: Date };

export interface BotPayments {
  /** Null: the team sends how to pay by hand. */
  startForOrder(order: { id: string; isTest: boolean }): Promise<BotPaymentStart | null>;
}

/** Records a file the customer sent as a transfer proof (`reply` is what the bot says). */
export interface BotProofReceiver {
  receiveProof(input: {
    phone: string;
    isTest: boolean;
    file: { mediaId: string; mimeType: string | null };
  }): Promise<
    | { status: 'received'; orderNumber: number; reply: string }
    | { status: 'needs_person'; reply: string }
  >;
}

/** Tells the staff outside the app (push notifications) that a proof waits for them. */
export interface BotStaffAlerts {
  proofReceived(input: {
    sessionId: string;
    isTest: boolean;
    orderNumber: number | null;
  }): Promise<void>;
}

export interface BotRuntimeOptions {
  /** Null when WhatsApp is not configured: the runtime ignores inbound messages. */
  messenger: WhatsAppMessenger | null;
  /** Null when no LLM is configured: the bot answers a fixed greeting. */
  llm: LlmProvider | null;
  /** Meta catalog id for the native cart (null: list messages). */
  catalogId?: string | null;
  /** Privacy policy linked from the greeting (null: no link). */
  privacyPolicyUrl?: string | null;
  /** Null: the bot says the team will send how to pay. */
  payments: BotPayments | null;
  /** Null: files are stored in the chat only, for a person to look at. */
  proofs?: BotProofReceiver | null;
  /** Null: nobody is notified outside the app. */
  staffAlerts?: BotStaffAlerts | null;
  logger: Logger;
}

export interface BotRuntime {
  handleInbound: InboundHandler;
  /** Tells a customer about their order (payment received, link expired...). */
  notifyOrderCustomer: OrderCustomerNotifier;
  /**
   * After staff confirm an order's full payment from the chat: hands the conversation back to
   * the bot, silently (the customer already got the confirmation), unless another proof waits.
   */
  returnToAssistantAfterPayment(orderId: string): Promise<void>;
  /** POST /order-notices/:id: the operator tells the customer their order is ready / on its way. */
  orderNoticeRouter: Router | null;
  /** /chats: WhatsApp inbox where staff answer conversations handed to a human. */
  inboxRouter: Router | null;
  /** Cancels pending burst timers (graceful shutdown). */
  stop(): void;
}

/** Context the bot resumes with after a person: the cart is kept, the flow restarts. */
const resetFlowContext = (raw: unknown) => ({
  ...parseContext(raw),
  flow: emptyContext().flow,
  needsHuman: false,
});

/** Composition root of the WhatsApp bot. */
export function createBotRuntime({
  messenger,
  llm,
  payments,
  proofs = null,
  staffAlerts = null,
  catalogId = null,
  privacyPolicyUrl = null,
  logger,
}: BotRuntimeOptions): BotRuntime {
  if (!messenger) {
    return {
      handleInbound: async () => undefined,
      notifyOrderCustomer: async () => undefined,
      returnToAssistantAfterPayment: async () => undefined,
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
    async afterOrderCreated(order, session) {
      const none = { paymentUrl: null, expiresAt: null };
      if (!payments) return none;
      try {
        const start = await payments.startForOrder({ id: order.id, isTest: session.isTest });
        if (start?.kind === 'link')
          return { paymentUrl: start.paymentUrl, expiresAt: start.expiresAt };
        if (start?.kind === 'transfer') {
          return { ...none, transferInstructions: start.instructions, paymentDueAt: start.dueAt };
        }
        return none;
      } catch (error) {
        // The order exists; the team can send payment details manually.
        botLogger.error({ err: error, orderId: order.id }, 'Could not start the order payment');
        return none;
      }
    },
  };

  const sendToOrderConversation = createOrderConversationSender({
    findOrderConversation: (orderId) => botRepository.findOrderConversation(orderId),
    // Same queue as the bot, so a notice never interleaves with a bot answer.
    send: (session, text) =>
      queue.run(`session:${session.id}`, () => outbound.reply(session, text, { role: 'SYSTEM' })),
  });

  const notifyOrderCustomer: OrderCustomerNotifier = async (orderId, text) => {
    if ((await sendToOrderConversation(orderId, text)) === 'outside_window') {
      botLogger.warn({ orderId }, 'Outside the 24 h window: notification needs a Meta template');
    }
  };

  const flowEngine = createFlowEngine({
    outbound,
    catalogId,
    privacyPolicyUrl,
    tools: toolDependencies,
    getDeliveryPolicy: async () => (await settingsService.getSettings()).deliveryPolicyText,
    customerNames: {
      needsName: async (session) =>
        (await botRepository.countCustomerOrders(session.customerPhone, session.isTest)) === 0,
      saveName: (session, name) =>
        setCustomerNameFromChat({ phone: session.customerPhone, isTest: session.isTest, name }),
    },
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
    onFile: proofs
      ? async ({ sessionId, phone, isTest, media, canReply }) => {
          const result = await proofs.receiveProof({
            phone,
            isTest,
            file: { mediaId: media.id, mimeType: media.mimeType },
          });
          // Not awaited: the customer's answer never waits on the push services.
          void staffAlerts?.proofReceived({
            sessionId,
            isTest,
            orderNumber: result.status === 'received' ? result.orderNumber : null,
          });
          if (!canReply) return;
          // The bot cannot read files: a person verifies the proof (or picks the order) in Chats.
          await botRepository.setHandoff(sessionId);
          await queue.run(`session:${sessionId}`, () =>
            outbound.reply({ id: sessionId, customerPhone: phone }, result.reply),
          );
        }
      : undefined,
    isBotEnabled: async () => (await settingsService.getSettings()).botEnabled,
    logger: botLogger,
  });

  const orderNoticeRouter = createOrderNoticeRouter(
    createNoticesController({
      findOrder: (orderId, isTest) => botRepository.findNoticeOrder(orderId, isTest),
      claim: (orderId, isTest) => claimReadyNotice(orderId, { isTest }),
      release: (orderId, isTest) => releaseReadyNotice(orderId, { isTest }),
      send: sendToOrderConversation,
    }),
  );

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
    resetFlow: resetFlowContext,
    findPendingTransferPhones: (phones, isTest) =>
      inboxRepository.findPendingTransferPhones(phones, isTest),
    findMessageMedia: (sessionId, messageId, isTest) =>
      inboxRepository.findMessageMedia(sessionId, messageId, isTest),
    // Files stay in WhatsApp: staff open them through the API, nothing is stored here.
    downloadMedia: (mediaId) => messenger.downloadMedia(mediaId),
  });

  async function returnToAssistantAfterPayment(orderId: string): Promise<void> {
    const session = await inboxRepository.findHandoffForOrder(orderId, new Date());
    if (!session) return;
    const pending = await inboxRepository.findPendingTransferPhones(
      [session.customerPhone],
      session.isTest,
    );
    if (pending.size > 0) return;
    await inboxRepository.release(
      session.id,
      session.isTest,
      resetFlowContext(session.context) as Prisma.InputJsonValue,
    );
  }

  return {
    handleInbound,
    notifyOrderCustomer,
    returnToAssistantAfterPayment,
    orderNoticeRouter,
    inboxRouter: createInboxRouter(createInboxController(inboxService)),
    stop: () => debouncer.clear(),
  };
}
