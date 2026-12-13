import type { Logger } from 'pino';

import { normalizePhone } from '../../../shared/phone/normalize-phone.js';
import type { InboundMessage } from '../../whatsapp/index.js';
import { BOT_MESSAGES } from '../bot.constants.js';
import type { BotOutbound } from './conversation.outbound.js';
import type { BurstDebouncer, PhoneQueue } from './conversation.queue.js';
import type { BotRepository } from './conversation.repository.js';

export interface InboundHandlerDependencies {
  repository: Pick<BotRepository, 'recordInbound'>;
  outbound: BotOutbound;
  queue: PhoneQueue;
  debouncer: Pick<BurstDebouncer, 'schedule'>;
  /**
   * Guided flow (buttons). Runs immediately for taps and expected answers; returns false for
   * free text outside the flow, which then goes to the debounced LLM processor.
   */
  guided?: (
    sessionId: string,
    input: {
      text: string | null;
      replyId: string | null;
      order: InboundMessage['order'];
      isNewSession: boolean;
    },
  ) => Promise<boolean>;
  /**
   * A file (image or PDF) the customer sent: usually a transfer proof. Runs even when nobody
   * may answer (bot paused, human in charge), so the proof still reaches the order;
   * `canReply` says whether the bot may tell the customer anything.
   */
  onFile?: (input: {
    sessionId: string;
    phone: string;
    isTest: boolean;
    media: NonNullable<InboundMessage['media']>;
    canReply: boolean;
  }) => Promise<void>;
  /** Reads the Admin's switch on every message, so pausing the bot takes effect at once. */
  isBotEnabled: () => Promise<boolean>;
  logger: Logger;
}

/** Media placeholder stored as content when the customer sends a file without caption. */
const MEDIA_PLACEHOLDER = { image: '[imagen]', document: '[documento]' } as const;
const UNSUPPORTED_PLACEHOLDER = (type: string) => `[mensaje no soportado: ${type}]`;

/** Text stored in the history for messages without text (cart, media, unsupported). */
function placeholderFor(message: InboundMessage): string {
  if (message.order) {
    const items = message.order.items.map((item) => `${item.quantity} × ${item.productRetailerId}`);
    return `[Carrito del catálogo: ${items.join(', ')}]`;
  }
  if (message.media) return MEDIA_PLACEHOLDER[message.media.kind];
  return UNSUPPORTED_PLACEHOLDER(message.type);
}

/**
 * Entry point of every customer message: records it, then either answers a fixed fallback
 * (unsupported types) or schedules the bot to answer once the customer stops typing.
 */
export function createInboundHandler({
  repository,
  outbound,
  queue,
  debouncer,
  guided,
  onFile,
  isBotEnabled,
  logger,
}: InboundHandlerDependencies) {
  async function handleOne(message: InboundMessage, phone: string): Promise<void> {
    const content = message.text ?? placeholderFor(message);

    const recorded = await repository.recordInbound({
      phone,
      profileName: message.profileName,
      waMessageId: message.waMessageId,
      content,
      mediaType: message.media?.kind ?? null,
      mediaId: message.media?.id ?? null,
      receivedAt: message.receivedAt,
    });

    if (recorded.status === 'duplicate') {
      logger.debug({ waMessageId: message.waMessageId }, 'Duplicate WhatsApp message ignored');
      return;
    }

    // The message is always stored; the bot stays silent when paused or when a human took over.
    const canReply = recorded.sessionStatus !== 'HANDOFF' && (await isBotEnabled());

    if (message.media && onFile) {
      await onFile({
        sessionId: recorded.sessionId,
        phone,
        isTest: recorded.isTest,
        media: message.media,
        canReply,
      });
      return;
    }
    if (!canReply) return;

    if (!message.isSupported) {
      await outbound.reply(
        { id: recorded.sessionId, customerPhone: phone },
        BOT_MESSAGES.unsupportedType,
      );
      return;
    }

    const handledByFlow = guided
      ? await guided(recorded.sessionId, {
          text: message.text,
          replyId: message.replyId,
          order: message.order,
          isNewSession: recorded.isNewSession,
        })
      : false;
    if (handledByFlow) return;

    debouncer.schedule(recorded.sessionId);
  }

  return async function handleInbound(messages: InboundMessage[]): Promise<void> {
    await Promise.all(
      messages.map((message) => {
        const phone = normalizePhone(message.from);
        if (!phone) {
          logger.warn(
            { waMessageId: message.waMessageId },
            'Inbound WhatsApp message with invalid phone',
          );
          return Promise.resolve();
        }

        return queue
          .run(phone, () => handleOne(message, phone))
          .catch((error: unknown) => {
            logger.error(
              { err: error, waMessageId: message.waMessageId },
              'Failed to record inbound message',
            );
          });
      }),
    );
  };
}
