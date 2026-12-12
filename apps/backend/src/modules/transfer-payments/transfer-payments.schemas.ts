import { z } from 'zod';

import { PROOF_LIMITS } from './transfer-payments.constants.js';

const VALIDATION_MESSAGES = {
  paymentIdInvalid: 'El identificador del pago no es válido.',
  orderIdInvalid: 'El identificador del pedido no es válido.',
  sessionIdInvalid: 'La conversación no es válida.',
  amountInvalid: 'El monto confirmado debe ser un valor positivo.',
  referenceTooLong: `La referencia admite hasta ${PROOF_LIMITS.referenceMax} caracteres.`,
  reasonRange: `El motivo debe tener entre ${PROOF_LIMITS.rejectReasonMin} y ${PROOF_LIMITS.rejectReasonMax} caracteres.`,
} as const;

export const paymentIdParamSchema = z.object({
  paymentId: z.uuid(VALIDATION_MESSAGES.paymentIdInvalid),
});

export const orderIdParamSchema = z.object({
  orderId: z.uuid(VALIDATION_MESSAGES.orderIdInvalid),
});

export const sessionQuerySchema = z.object({
  sessionId: z.uuid(VALIDATION_MESSAGES.sessionIdInvalid),
});

export const confirmTransferSchema = z.strictObject({
  amount: z
    .number(VALIDATION_MESSAGES.amountInvalid)
    .positive(VALIDATION_MESSAGES.amountInvalid)
    .max(100_000_000, VALIDATION_MESSAGES.amountInvalid)
    .multipleOf(0.01, VALIDATION_MESSAGES.amountInvalid),
  reference: z.preprocess(
    (value) => (typeof value === 'string' && !value.trim() ? undefined : value),
    z
      .string()
      .trim()
      .max(PROOF_LIMITS.referenceMax, VALIDATION_MESSAGES.referenceTooLong)
      .optional(),
  ),
});

export const rejectTransferSchema = z.strictObject({
  reason: z
    .string(VALIDATION_MESSAGES.reasonRange)
    .trim()
    .min(PROOF_LIMITS.rejectReasonMin, VALIDATION_MESSAGES.reasonRange)
    .max(PROOF_LIMITS.rejectReasonMax, VALIDATION_MESSAGES.reasonRange),
});
