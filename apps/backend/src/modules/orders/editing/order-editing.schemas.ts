import { z } from 'zod';

import { phoneSchema } from '../../../shared/phone/phone-schema.js';
import { MAX_QUANTITY_PER_PRODUCT } from '../orders.constants.js';

const nullableText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' && !value.trim() ? null : value),
    z.string().trim().max(max).nullable().optional(),
  );

const nullablePhone = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? null : value),
  phoneSchema.nullable().optional(),
);

const editOrderItemSchema = z
  .object({
    productId: z.uuid(),
    quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_PRODUCT),
  })
  .strict();

export const updateOrderSchema = z
  .object({
    customerPhone: nullablePhone,
    customerName: nullableText(120),
    eventId: nullableText(64),
    deliveryMethod: z.enum(['PICKUP', 'DELIVERY']).optional(),
    deliveryAddress: nullableText(500),
    deliveryNotes: nullableText(500),
    deliveryFee: z.number().min(0).max(1_000_000).multipleOf(0.01).optional(),
    scheduledFor: z.iso
      .datetime({ offset: true })
      .transform((value) => new Date(value))
      .optional(),
    items: z.array(editOrderItemSchema).min(1).max(50).optional(),
    reason: nullableText(300),
  })
  .strict();

export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
