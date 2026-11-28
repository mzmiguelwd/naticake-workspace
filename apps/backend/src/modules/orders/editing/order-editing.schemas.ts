import { z } from 'zod';

import { phoneSchema } from '../../../shared/phone/phone-schema.js';
import {
  DELIVERY_METHODS,
  MAX_QUANTITY_PER_PRODUCT,
  POS_PAYMENT_METHODS,
} from '../orders.constants.js';

const MAX_TOTAL_QUANTITY = 100;

const nullableText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' && !value.trim() ? null : value),
    z.string().trim().max(max).nullable().optional(),
  );

const nullablePhone = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? null : value),
  phoneSchema.nullable().optional(),
);

const nullableUuid = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? null : value),
  z.uuid('El identificador del evento no es válido.').nullable().optional(),
);

const editOrderItemSchema = z.strictObject({
  productId: z.uuid(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_PRODUCT),
});

export const updateOrderSchema = z
  .strictObject({
    customerPhone: nullablePhone,
    customerName: nullableText(100),
    eventId: nullableUuid,
    deliveryMethod: z.enum(DELIVERY_METHODS).optional(),
    deliveryAddress: nullableText(500),
    deliveryNotes: nullableText(500),
    deliveryFee: z.number().min(0).max(1_000_000).multipleOf(0.01).optional(),
    discount: z.number().min(0).max(100_000_000).multipleOf(0.01).optional(),
    discountReason: nullableText(200),
    scheduledFor: z.iso
      .datetime({ offset: true })
      .transform((value) => new Date(value))
      .optional(),
    items: z.array(editOrderItemSchema).min(1).max(50).optional(),
    reason: nullableText(300),
    refundConfirmed: z.boolean().optional(),
    refundMethod: z.enum(POS_PAYMENT_METHODS).optional(),
  })
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: 'custom',
        message: 'Debes enviar al menos un campo para actualizar.',
      });
    }

    if (data.discount !== undefined && data.discount > 0 && !data.discountReason) {
      ctx.addIssue({
        code: 'custom',
        path: ['discountReason'],
        message: 'Debes indicar el motivo del descuento.',
      });
    }

    if (data.refundConfirmed && !data.refundMethod) {
      ctx.addIssue({
        code: 'custom',
        path: ['refundMethod'],
        message: 'Debes indicar el método de devolución.',
      });
    }

    if (!data.items) return;

    const uniqueIds = new Set(data.items.map((item) => item.productId));
    if (uniqueIds.size !== data.items.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['items'],
        message: 'No repitas el mismo producto en la lista de ítems.',
      });
    }

    const totalQuantity = data.items.reduce((sum, item) => sum + item.quantity, 0);
    if (totalQuantity > MAX_TOTAL_QUANTITY) {
      ctx.addIssue({
        code: 'custom',
        path: ['items'],
        message: `La cantidad total máxima es ${MAX_TOTAL_QUANTITY}.`,
      });
    }
  });

export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
