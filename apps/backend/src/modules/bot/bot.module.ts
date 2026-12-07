import type { Logger } from 'pino';

import { settingsService } from '../settings/index.js';
import type { InboundHandler, WhatsAppMessenger } from '../whatsapp/index.js';
import { BOT_TIMING } from './bot.constants.js';
import { createInboundHandler } from './bot.inbound.js';
import { createBotOutbound } from './bot.outbound.js';
import { createPlaceholderProcessor } from './bot.processor.js';
import { BurstDebouncer, PhoneQueue } from './bot.queue.js';
import { botRepository } from './bot.repository.js';

export interface BotRuntimeOptions {
  /** Null when WhatsApp is not configured: the runtime ignores inbound messages. */
  messenger: WhatsAppMessenger | null;
  logger: Logger;
}

export interface BotRuntime {
  handleInbound: InboundHandler;
  /** Cancels pending burst timers (graceful shutdown). */
  stop(): void;
}

/** Composition root of the WhatsApp bot. */
export function createBotRuntime({ messenger, logger }: BotRuntimeOptions): BotRuntime {
  if (!messenger) {
    return { handleInbound: async () => undefined, stop: () => undefined };
  }

  const botLogger = logger.child({ component: 'bot' });
  const queue = new PhoneQueue();
  const outbound = createBotOutbound({ repository: botRepository, messenger, logger: botLogger });
  const processSession = createPlaceholderProcessor({
    repository: botRepository,
    outbound,
    logger: botLogger,
  });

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
