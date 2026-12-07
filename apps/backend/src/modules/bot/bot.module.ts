import type { Logger } from 'pino';

import { getMenu } from '../catalog/index.js';
import { orderCreationService } from '../orders/index.js';
import { settingsService } from '../settings/index.js';
import type { InboundHandler, WhatsAppMessenger } from '../whatsapp/index.js';
import { BOT_TIMING } from './bot.constants.js';
import { createInboundHandler } from './bot.inbound.js';
import { createLlmProcessor } from './bot.orchestrator.js';
import { createBotOutbound } from './bot.outbound.js';
import { createPlaceholderProcessor } from './bot.processor.js';
import { BurstDebouncer, PhoneQueue } from './bot.queue.js';
import { botRepository } from './bot.repository.js';
import type { SessionProcessor } from './bot.types.js';
import type { LlmProvider } from './llm/llm.types.js';
import type { ToolDependencies } from './tools/tools.types.js';

export interface BotRuntimeOptions {
  /** Null when WhatsApp is not configured: the runtime ignores inbound messages. */
  messenger: WhatsAppMessenger | null;
  /** Null when no LLM is configured: the bot answers a fixed greeting. */
  llm: LlmProvider | null;
  logger: Logger;
}

export interface BotRuntime {
  handleInbound: InboundHandler;
  /** Cancels pending burst timers (graceful shutdown). */
  stop(): void;
}

/** Real implementations of what the bot tools need. */
const toolDependencies: ToolDependencies = {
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

  // Replaced by the payment gateway (Wompi) in the next step.
  afterOrderCreated: async () => ({ paymentUrl: null, expiresAt: null }),

  findCustomerOrder: (phone, isTest, orderNumber) =>
    botRepository.findCustomerOrder(phone, isTest, orderNumber),

  requestHuman: (sessionId) => botRepository.setHandoff(sessionId),
};

/** Composition root of the WhatsApp bot. */
export function createBotRuntime({ messenger, llm, logger }: BotRuntimeOptions): BotRuntime {
  if (!messenger) {
    return { handleInbound: async () => undefined, stop: () => undefined };
  }

  const botLogger = logger.child({ component: 'bot' });
  const queue = new PhoneQueue();
  const outbound = createBotOutbound({ repository: botRepository, messenger, logger: botLogger });

  const processSession: SessionProcessor = llm
    ? createLlmProcessor({
        repository: botRepository,
        outbound,
        provider: llm,
        tools: toolDependencies,
        getSettings: () => settingsService.getSettings(),
        getSchedule: () => settingsService.getSchedule(),
        logger: botLogger,
      })
    : createPlaceholderProcessor({ repository: botRepository, outbound, logger: botLogger });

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
    isBotEnabled: async () => (await settingsService.getSettings()).botEnabled,
    logger: botLogger,
  });

  return { handleInbound, stop: () => debouncer.clear() };
}
