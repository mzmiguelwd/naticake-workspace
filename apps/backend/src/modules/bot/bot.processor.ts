import type { Logger } from 'pino';

import { BOT_MESSAGES } from './bot.constants.js';
import type { BotOutbound } from './bot.outbound.js';
import type { BotRepository } from './bot.repository.js';
import type { SessionProcessor } from './bot.types.js';

export interface PlaceholderProcessorDependencies {
  repository: Pick<BotRepository, 'findSession'>;
  outbound: BotOutbound;
  logger: Logger;
}

/**
 * Temporary processor used until the LLM orchestrator lands: confirms the full
 * WhatsApp -> backend -> WhatsApp loop works end to end with a fixed greeting.
 */
export function createPlaceholderProcessor({
  repository,
  outbound,
  logger,
}: PlaceholderProcessorDependencies): SessionProcessor {
  return async (sessionId) => {
    const session = await repository.findSession(sessionId);
    if (!session || session.status !== 'ACTIVE') {
      logger.debug({ sessionId }, 'Session not active, skipping bot reply');
      return;
    }

    await outbound.reply(session, BOT_MESSAGES.placeholderGreeting);
  };
}
