import type { Logger } from 'pino';

import type { WhatsAppMessenger } from '../whatsapp/index.js';
import { splitOutboundText } from './bot.messages.js';
import type { BotRepository } from './bot.repository.js';

export interface BotOutboundDependencies {
  repository: Pick<BotRepository, 'recordOutbound'>;
  messenger: WhatsAppMessenger;
  logger: Logger;
}

/** Sends a reply to the customer and stores each chunk as an ASSISTANT/SYSTEM message. */
export function createBotOutbound({ repository, messenger, logger }: BotOutboundDependencies) {
  return {
    async reply(
      session: { id: string; customerPhone: string },
      text: string,
      options: {
        role?: 'ASSISTANT' | 'SYSTEM';
        tokensUsed?: number | null;
        sentById?: string | null;
      } = {},
    ): Promise<void> {
      const chunks = splitOutboundText(text);

      for (const [index, chunk] of chunks.entries()) {
        const { waMessageId } = await messenger.sendText(session.customerPhone, chunk);

        await repository.recordOutbound({
          sessionId: session.id,
          role: options.role ?? 'ASSISTANT',
          content: chunk,
          waMessageId,
          // Tokens belong to the LLM call, so they are recorded once, on the first chunk.
          tokensUsed: index === 0 ? (options.tokensUsed ?? null) : null,
          sentById: options.sentById ?? null,
        });
      }

      logger.debug({ sessionId: session.id, chunks: chunks.length }, 'Bot reply sent');
    },
  };
}

export type BotOutbound = ReturnType<typeof createBotOutbound>;
