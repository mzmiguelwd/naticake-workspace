import { z } from 'zod';

/**
 * Shape of `ChatSession.context`: the bot's working memory for one conversation.
 * It is JSON in the database, so it is always parsed (never trusted) before use.
 */
const cartLineSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
});

const deliverySchema = z.object({
  method: z.enum(['PICKUP', 'DELIVERY']),
  address: z.string().nullable(),
  notes: z.string().nullable(),
  /** ISO instant chosen by the customer, already validated against the schedule. */
  scheduledFor: z.string(),
});

export const conversationContextSchema = z.object({
  cart: z.array(cartLineSchema).default([]),
  delivery: deliverySchema.nullable().default(null),
  /** Last order created in this conversation (duplicate-confirmation guard, payment step). */
  pendingOrderId: z.string().nullable().default(null),
  pendingOrderNumber: z.number().int().nullable().default(null),
  /** Set when the LLM failed: a human should look at this conversation. */
  needsHuman: z.boolean().default(false),
});

export type ConversationContext = z.infer<typeof conversationContextSchema>;
export type CartLine = z.infer<typeof cartLineSchema>;
export type DeliveryChoice = z.infer<typeof deliverySchema>;

export function emptyContext(): ConversationContext {
  return conversationContextSchema.parse({});
}

/** A corrupted or outdated context is reset instead of breaking the conversation. */
export function parseContext(raw: unknown): ConversationContext {
  const parsed = conversationContextSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : emptyContext();
}
