import { z } from 'zod';

import { DEFAULT_PAGE, MAX_PAGE } from '../../shared/http/pagination.js';
import {
  CANCEL_REASON_MAX_LENGTH,
  CANCEL_REASON_MIN_LENGTH,
  MAX_ORDER_NUMBER,
  ORDER_STATUSES,
} from './orders.constants.js';

/** Messages shown to the end user (Spanish). */
const VALIDATION_MESSAGES = {
  idInvalid: 'El identificador del pedido no es válido.',
  orderNumberInvalid: 'Introduce un número de pedido válido.',
  statusInvalid: 'El estado indicado no es válido.',
  pageInvalid: 'La página debe ser un entero mayor o igual a 1.',
  reasonType: 'El motivo debe ser texto.',
  reasonTooShort: `El motivo debe tener al menos ${CANCEL_REASON_MIN_LENGTH} caracteres.`,
  reasonTooLong: `El motivo admite hasta ${CANCEL_REASON_MAX_LENGTH} caracteres.`,
  refundType: 'La confirmación del reembolso debe ser verdadero o falso.',
} as const;

const POSITIVE_INTEGER = /^[1-9]\d*$/;

const status = z.enum(ORDER_STATUSES, VALIDATION_MESSAGES.statusInvalid);

export const orderIdParamSchema = z.object({ id: z.uuid(VALIDATION_MESSAGES.idInvalid) });

/** Strict: a client can never send its own scope (for example `isTest`). */
export const listOrdersQuerySchema = z.strictObject({
  status: z
    .union([status, z.array(status)], VALIDATION_MESSAGES.statusInvalid)
    .optional()
    .transform((value) => (Array.isArray(value) || value === undefined ? value : [value])),
  page: z.coerce
    .number(VALIDATION_MESSAGES.pageInvalid)
    .int(VALIDATION_MESSAGES.pageInvalid)
    .min(1, VALIDATION_MESSAGES.pageInvalid)
    .max(MAX_PAGE, VALIDATION_MESSAGES.pageInvalid)
    .default(DEFAULT_PAGE),
});

export const cancellationQuerySchema = z.strictObject({
  orderNumber: z
    .string(VALIDATION_MESSAGES.orderNumberInvalid)
    .regex(POSITIVE_INTEGER, VALIDATION_MESSAGES.orderNumberInvalid)
    .transform(Number)
    .pipe(z.number().int().max(MAX_ORDER_NUMBER, VALIDATION_MESSAGES.orderNumberInvalid)),
});

const refundConfirmed = z.boolean(VALIDATION_MESSAGES.refundType).optional();

export const cancelOrderSchema = z.strictObject({
  reason: z
    .string(VALIDATION_MESSAGES.reasonType)
    .trim()
    .min(CANCEL_REASON_MIN_LENGTH, VALIDATION_MESSAGES.reasonTooShort)
    .max(CANCEL_REASON_MAX_LENGTH, VALIDATION_MESSAGES.reasonTooLong),
  refundConfirmed,
});

/** `reason` is only required for CANCELLED, which the state machine enforces. */
export const transitionOrderSchema = z.strictObject({
  to: status,
  reason: z
    .string(VALIDATION_MESSAGES.reasonType)
    .trim()
    .max(CANCEL_REASON_MAX_LENGTH, VALIDATION_MESSAGES.reasonTooLong)
    .optional(),
  refundConfirmed,
});
