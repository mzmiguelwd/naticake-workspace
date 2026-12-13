import { z } from 'zod';

// Meta's webhook payload, validated loosely: unknown fields are ignored and only what the
// bot uses is required. Reference: WhatsApp Cloud API "messages" webhook field.

const mediaSchema = z.object({
  id: z.string().min(1),
  mime_type: z.string().optional(),
  caption: z.string().optional(),
  filename: z.string().optional(),
});

const inboundMessageSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  timestamp: z.string().optional(),
  type: z.string().min(1),
  text: z.object({ body: z.string() }).optional(),
  image: mediaSchema.optional(),
  document: mediaSchema.optional(),
  button: z.object({ text: z.string().optional(), payload: z.string().optional() }).optional(),
  order: z
    .object({
      catalog_id: z.string().optional(),
      product_items: z
        .array(
          z.object({
            product_retailer_id: z.string(),
            quantity: z.coerce.number().int(),
          }),
        )
        .default([]),
    })
    .optional(),
  interactive: z
    .object({
      button_reply: z.object({ id: z.string(), title: z.string() }).optional(),
      list_reply: z.object({ id: z.string(), title: z.string() }).optional(),
    })
    .optional(),
});

const contactSchema = z.object({
  wa_id: z.string().optional(),
  profile: z.object({ name: z.string().optional() }).optional(),
});

const statusSchema = z.object({
  id: z.string().optional(),
  status: z.string().optional(),
  recipient_id: z.string().optional(),
});

const changeSchema = z.object({
  field: z.string().optional(),
  value: z
    .object({
      metadata: z.object({ phone_number_id: z.string().optional() }).optional(),
      contacts: z.array(contactSchema).optional(),
      messages: z.array(inboundMessageSchema).optional(),
      statuses: z.array(statusSchema).optional(),
    })
    .optional(),
});

export const webhookPayloadSchema = z.object({
  object: z.string(),
  entry: z
    .array(z.object({ id: z.string().optional(), changes: z.array(changeSchema).default([]) }))
    .default([]),
});

export const verificationQuerySchema = z.object({
  'hub.mode': z.string().optional(),
  'hub.verify_token': z.string().optional(),
  // Digits only: it is echoed back to Meta.
  'hub.challenge': z
    .string()
    .regex(/^\d{1,15}$/)
    .optional(),
});

export type WebhookPayload = z.infer<typeof webhookPayloadSchema>;
export type InboundMessagePayload = z.infer<typeof inboundMessageSchema>;
