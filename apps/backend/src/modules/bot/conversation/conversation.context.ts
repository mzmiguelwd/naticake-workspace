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

/** Step of the guided (buttons) flow. `idle` means no flow in progress. */
export const FLOW_STEPS = [
  'idle',
  'choosing_product',
  'choosing_quantity',
  'cart_review',
  'choosing_method',
  'awaiting_address',
  'choosing_day',
  'choosing_time',
  'awaiting_name',
  'confirming',
] as const;

const flowSchema = z.object({
  step: z.enum(FLOW_STEPS).default('idle'),
  /** Product waiting for a quantity. */
  productId: z.string().nullable().default(null),
  method: z.enum(['PICKUP', 'DELIVERY']).nullable().default(null),
  address: z.string().nullable().default(null),
  /** Local date chosen before picking the time. */
  day: z.string().nullable().default(null),
});

export const conversationContextSchema = z.object({
  flow: flowSchema.default({
    step: 'idle',
    productId: null,
    method: null,
    address: null,
    day: null,
  }),
  cart: z.array(cartLineSchema).default([]),
  delivery: deliverySchema.nullable().default(null),
  /** Last order created in this conversation (duplicate-confirmation guard, payment step). */
  pendingOrderId: z.string().nullable().default(null),
  pendingOrderNumber: z.number().int().nullable().default(null),
  /** The customer already gave (or confirmed) the name for their orders in this conversation. */
  customerNameConfirmed: z.boolean().default(false),
  /** Name given in this conversation, shown in the order summary. */
  orderName: z.string().nullable().default(null),
  /** Set when the LLM failed: a human should look at this conversation. */
  needsHuman: z.boolean().default(false),
});

export type ConversationContext = z.infer<typeof conversationContextSchema>;
export type CartLine = z.infer<typeof cartLineSchema>;
export type DeliveryChoice = z.infer<typeof deliverySchema>;
export type FlowState = z.infer<typeof flowSchema>;
export type FlowStep = FlowState['step'];

export function emptyContext(): ConversationContext {
  return conversationContextSchema.parse({});
}

/** A corrupted or outdated context is reset instead of breaking the conversation. */
export function parseContext(raw: unknown): ConversationContext {
  const parsed = conversationContextSchema.safeParse(raw ?? {});
  return parsed.success ? parsed.data : emptyContext();
}
