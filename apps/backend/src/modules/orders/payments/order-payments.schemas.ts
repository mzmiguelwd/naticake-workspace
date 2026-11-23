import { z } from 'zod';

import { PAYMENT_REFERENCE_MAX_LENGTH, POS_PAYMENT_METHODS } from '../orders.constants.js';

const VALIDATION_MESSAGES = {
  methodInvalid: 'El método de pago indicado no es válido.',
  amountInvalid: 'El monto del pago debe ser un valor positivo.',
  referenceTooLong: `La referencia admite hasta ${PAYMENT_REFERENCE_MAX_LENGTH} caracteres.`,
  paymentsMin: 'Debes registrar al menos un pago.',
  paymentsMax: 'Se admiten máximo 10 pagos por operación.',
} as const;

const optionalReference = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
  z
    .string()
    .trim()
    .max(PAYMENT_REFERENCE_MAX_LENGTH, VALIDATION_MESSAGES.referenceTooLong)
    .optional(),
);

const paymentEntrySchema = z.strictObject({
  method: z.enum(POS_PAYMENT_METHODS, VALIDATION_MESSAGES.methodInvalid),
  amount: z
    .number(VALIDATION_MESSAGES.amountInvalid)
    .positive(VALIDATION_MESSAGES.amountInvalid)
    .max(100_000_000, VALIDATION_MESSAGES.amountInvalid)
    .multipleOf(0.01, VALIDATION_MESSAGES.amountInvalid),
  reference: optionalReference,
});

export const recordOrderPaymentsSchema = z.strictObject({
  payments: z
    .array(paymentEntrySchema)
    .min(1, VALIDATION_MESSAGES.paymentsMin)
    .max(10, VALIDATION_MESSAGES.paymentsMax),
});

export type RecordOrderPaymentsBody = z.infer<typeof recordOrderPaymentsSchema>;
