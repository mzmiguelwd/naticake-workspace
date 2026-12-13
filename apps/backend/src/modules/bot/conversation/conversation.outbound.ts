import type { Logger } from 'pino';

import type {
  ListSection,
  ProductListSection,
  ReplyButton,
  WhatsAppMessenger,
} from '../../whatsapp/index.js';
import type { BotRepository } from './conversation.repository.js';
import { splitOutboundText } from './conversation.split.js';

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

    /** Message with up to 3 reply buttons (guided flow). */
    async buttons(
      session: { id: string; customerPhone: string },
      body: string,
      buttons: ReplyButton[],
    ): Promise<void> {
      const { waMessageId } = await messenger.sendButtons(session.customerPhone, body, buttons);
      await repository.recordOutbound({
        sessionId: session.id,
        role: 'ASSISTANT',
        // Stored as text so the history (and the LLM fallback) knows what was offered.
        content: `${body}\n[Opciones: ${buttons.map((button) => button.title).join(' | ')}]`,
        waMessageId,
      });
    },

    /** Multi-product catalog message (native cart). */
    async productList(
      session: { id: string; customerPhone: string },
      message: {
        catalogId: string;
        header: string;
        body: string;
        footer?: string;
        sections: ProductListSection[];
      },
    ): Promise<void> {
      const { waMessageId } = await messenger.sendProductList(session.customerPhone, message);
      const count = message.sections.reduce(
        (total, section) => total + section.productRetailerIds.length,
        0,
      );
      await repository.recordOutbound({
        sessionId: session.id,
        role: 'ASSISTANT',
        content: `${message.body}\n[Catálogo con ${count} productos]`,
        waMessageId,
      });
    },

    /** List message (max 10 rows) for products, days and times. */
    async list(
      session: { id: string; customerPhone: string },
      body: string,
      buttonLabel: string,
      sections: ListSection[],
    ): Promise<void> {
      const { waMessageId } = await messenger.sendList(
        session.customerPhone,
        body,
        buttonLabel,
        sections,
      );
      const options = sections.flatMap((section) => section.rows.map((row) => row.title));
      await repository.recordOutbound({
        sessionId: session.id,
        role: 'ASSISTANT',
        content: `${body}\n[Lista: ${options.join(' | ')}]`,
        waMessageId,
      });
    },
  };
}

export type BotOutbound = ReturnType<typeof createBotOutbound>;
