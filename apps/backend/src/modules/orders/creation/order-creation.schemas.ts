import { z } from 'zod';

import { phoneSchema } from '../../../shared/phone/phone-schema.js';
import {
  MAX_QUANTITY_PER_PRODUCT,
  MAX_TOTAL_QUANTITY,
  MIN_DELIVERY_ADDRESS_LENGTH,
  POS_PAYMENT_METHODS,
} from '../orders.constants.js';

export const INITIAL_ORDER_STATUSES = ['PENDING', 'DELIVERED'] as const;

const optionalText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
    z.string().trim().max(max).optional(),
  );

const optionalPhone = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
  phoneSchema.optional(),
);

const optionalUuid = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
  z.uuid('El identificador del evento no es válido.').optional(),
);

const orderItemSchema = z.strictObject({
  productId: z.uuid(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_PRODUCT),
});

const orderComboSchema = z.strictObject({
  comboId: z.uuid('El identificador del combo no es válido.'),
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_PRODUCT),
});

const orderDiscountSchema = z.strictObject({
  reason: z.string().trim().min(1, 'Debes indicar el motivo del descuento.').max(200),
  amount: z
    .number()
    .positive('El monto del descuento debe ser mayor a cero.')
    .max(100_000_000)
    .multipleOf(0.01),
});

export const createOrderSchema = z
  .strictObject({
    customerPhone: optionalPhone,
    customerName: optionalText(100),
    eventId: optionalUuid,
    items: z.array(orderItemSchema).min(1).max(50),
    combos: z.array(orderComboSchema).max(20).optional(),
    deliveryMethod: z.enum(['PICKUP', 'DELIVERY']),
    deliveryAddress: optionalText(500),
    deliveryNotes: optionalText(500),
    deliveryFee: z.number().min(0).max(1_000_000).multipleOf(0.01).optional(),
    discount: z.number().min(0).max(100_000_000).multipleOf(0.01).default(0),
    discountReason: optionalText(200),
    discounts: z.array(orderDiscountSchema).max(20).optional(),
    scheduledFor: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
    recordedAt: z.iso
      .datetime({ offset: true })
      .transform((value) => new Date(value))
      .optional(),
    initialStatus: z.enum(INITIAL_ORDER_STATUSES).default('PENDING'),
    isBulkEntry: z.boolean().default(false),
    initialPayments: z
      .array(
        z.strictObject({
          method: z.enum(POS_PAYMENT_METHODS),
          amount: z.number().positive().max(100_000_000).multipleOf(0.01),
        }),
      )
      .max(10)
      .optional(),
  })
  .superRefine((value, ctx) => {
    if (value.deliveryMethod === 'DELIVERY' && !value.customerPhone) {
      ctx.addIssue({
        code: 'custom',
        path: ['customerPhone'],
        message: 'El teléfono del cliente es obligatorio para envíos a domicilio.',
      });
    }

    if (
      value.deliveryMethod === 'DELIVERY' &&
      (!value.deliveryAddress || value.deliveryAddress.length < MIN_DELIVERY_ADDRESS_LENGTH)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['deliveryAddress'],
        message: `La dirección debe tener al menos ${MIN_DELIVERY_ADDRESS_LENGTH} caracteres.`,
      });
    }

    if (value.deliveryMethod === 'DELIVERY' && value.deliveryFee === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['deliveryFee'],
        message: 'La tarifa de domicilio es obligatoria.',
      });
    }

    if (!value.discounts?.length && value.discount > 0 && !value.discountReason) {
      ctx.addIssue({
        code: 'custom',
        path: ['discountReason'],
        message: 'Debes indicar el motivo del descuento.',
      });
    }

    if (!value.isBulkEntry) {
      const totalQuantity = value.items.reduce((sum, item) => sum + item.quantity, 0);
      if (totalQuantity > MAX_TOTAL_QUANTITY) {
        ctx.addIssue({
          code: 'custom',
          path: ['items'],
          message: `La cantidad total máxima es ${MAX_TOTAL_QUANTITY}.`,
        });
      }
    }
  });

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
