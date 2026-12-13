import { SUPPORTED_INBOUND_TYPES } from './whatsapp.constants.js';
import type { InboundMessagePayload, WebhookPayload } from './whatsapp.schemas.js';
import type { InboundMessage, ParsedWebhook } from './whatsapp.types.js';

const MILLISECONDS_PER_SECOND = 1000;
const SUPPORTED = new Set<string>(SUPPORTED_INBOUND_TYPES);

function extractText(message: InboundMessagePayload): string | null {
  if (message.text) return message.text.body;
  if (message.interactive?.button_reply) return message.interactive.button_reply.title;
  if (message.interactive?.list_reply) return message.interactive.list_reply.title;
  if (message.button?.text) return message.button.text;
  // A caption is how a customer explains an image or PDF ("este es el comprobante").
  return message.image?.caption ?? message.document?.caption ?? null;
}

function extractReplyId(message: InboundMessagePayload): string | null {
  return (
    message.interactive?.button_reply?.id ??
    message.interactive?.list_reply?.id ??
    message.button?.payload ??
    null
  );
}

function extractOrder(message: InboundMessagePayload): InboundMessage['order'] {
  if (message.type !== 'order' || !message.order) return null;
  return {
    catalogId: message.order.catalog_id ?? null,
    items: message.order.product_items.map((item) => ({
      productRetailerId: item.product_retailer_id,
      quantity: item.quantity,
    })),
  };
}

function extractMedia(message: InboundMessagePayload): InboundMessage['media'] {
  if (message.type === 'image' && message.image) {
    return { kind: 'image', id: message.image.id, mimeType: message.image.mime_type ?? null };
  }
  if (message.type === 'document' && message.document) {
    return {
      kind: 'document',
      id: message.document.id,
      mimeType: message.document.mime_type ?? null,
    };
  }
  return null;
}

function toDate(timestamp: string | undefined, fallback: Date): Date {
  const seconds = Number(timestamp);
  return Number.isFinite(seconds) && seconds > 0
    ? new Date(seconds * MILLISECONDS_PER_SECOND)
    : fallback;
}

/** Flattens Meta's nested webhook payload into the messages the bot cares about. */
export function parseWebhook(payload: WebhookPayload, now: Date = new Date()): ParsedWebhook {
  const messages: InboundMessage[] = [];
  let statusCount = 0;

  for (const entry of payload.entry) {
    for (const change of entry.changes) {
      const value = change.value;
      if (!value) continue;

      statusCount += value.statuses?.length ?? 0;

      for (const message of value.messages ?? []) {
        const contact = value.contacts?.find((item) => item.wa_id === message.from);

        messages.push({
          waMessageId: message.id,
          from: message.from,
          profileName: contact?.profile?.name?.trim() || null,
          receivedAt: toDate(message.timestamp, now),
          type: message.type,
          text: extractText(message),
          replyId: extractReplyId(message),
          order: extractOrder(message),
          media: extractMedia(message),
          isSupported: SUPPORTED.has(message.type),
          phoneNumberId: value.metadata?.phone_number_id ?? null,
        });
      }
    }
  }

  return { messages, statusCount };
}
