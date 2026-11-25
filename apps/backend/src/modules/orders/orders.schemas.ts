import { z } from 'zod';

import { DEFAULT_PAGE, MAX_PAGE } from '../../shared/http/pagination.js';
import {
  CANCEL_REASON_MAX_LENGTH,
  CANCEL_REASON_MIN_LENGTH,
  DELIVERY_METHODS,
  MAX_ORDER_NUMBER,
  ORDER_PAYMENT_STATUSES,
  ORDER_STATUSES,
  POSITIVE_INTEGER_PATTERN,
  SEARCH_MAX_LENGTH,
} from './orders.constants.js';

/** Messages shown to the end user (Spanish). */
const VALIDATION_MESSAGES = {
  idInvalid: 'El identificador del pedido no es válido.',
  eventIdInvalid: 'El identificador del evento no es válido.',
  orderNumberInvalid: 'Introduce un número de pedido válido.',
  statusInvalid: 'El estado indicado no es válido.',
  paymentStatusInvalid: 'El estado de pago indicado no es válido.',
  deliveryMethodInvalid: 'La modalidad indicada no es válida.',
  dateInvalid: 'Introduce una fecha y hora válidas.',
  dateRangeInvalid: 'La fecha final no puede ser anterior a la inicial.',
  searchInvalid: 'Busca por número de pedido o por teléfono.',
  searchTooLong: `La búsqueda admite hasta ${SEARCH_MAX_LENGTH} caracteres.`,
  pageInvalid: 'La página debe ser un entero mayor o igual a 1.',
  reasonType: 'El motivo debe ser texto.',
  reasonTooShort: `El motivo debe tener al menos ${CANCEL_REASON_MIN_LENGTH} caracteres.`,
  reasonTooLong: `El motivo admite hasta ${CANCEL_REASON_MAX_LENGTH} caracteres.`,
  refundType: 'La confirmación del reembolso debe ser verdadero o falso.',
} as const;

const status = z.enum(ORDER_STATUSES, VALIDATION_MESSAGES.statusInvalid);
const paymentStatus = z.enum(ORDER_PAYMENT_STATUSES, VALIDATION_MESSAGES.paymentStatusInvalid);

/** ISO 8601 with an offset, so the server never guesses the client's time zone. */
const scheduledDate = z.iso
  .datetime({ offset: true, error: VALIDATION_MESSAGES.dateInvalid })
  .transform((value) => new Date(value));

/** Only the digits are kept: they can match a phone number or an order number. */
const searchTerm = z
  .string(VALIDATION_MESSAGES.searchInvalid)
  .trim()
  .max(SEARCH_MAX_LENGTH, VALIDATION_MESSAGES.searchTooLong)
  .transform((value) => value.replace(/\D/g, ''))
  .pipe(z.string().min(1, VALIDATION_MESSAGES.searchInvalid));

export const orderIdParamSchema = z.object({ id: z.uuid(VALIDATION_MESSAGES.idInvalid) });

/** Strict: a client can never send its own scope (for example `isTest`). */
export const listOrdersQuerySchema = z
  .strictObject({
    status: z
      .union([status, z.array(status)], VALIDATION_MESSAGES.statusInvalid)
      .optional()
      .transform((value) => (Array.isArray(value) || value === undefined ? value : [value])),
    paymentStatus: z
      .union([paymentStatus, z.array(paymentStatus)], VALIDATION_MESSAGES.paymentStatusInvalid)
      .optional()
      .transform((value) => (Array.isArray(value) || value === undefined ? value : [value])),
    eventId: z
      .string(VALIDATION_MESSAGES.eventIdInvalid)
      .trim()
      .min(1, VALIDATION_MESSAGES.eventIdInvalid)
      .optional(),
    deliveryMethod: z.enum(DELIVERY_METHODS, VALIDATION_MESSAGES.deliveryMethodInvalid).optional(),
    scheduledFrom: scheduledDate.optional(),
    scheduledTo: scheduledDate.optional(),
    search: searchTerm.optional(),
    page: z.coerce
      .number(VALIDATION_MESSAGES.pageInvalid)
      .int(VALIDATION_MESSAGES.pageInvalid)
      .min(1, VALIDATION_MESSAGES.pageInvalid)
      .max(MAX_PAGE, VALIDATION_MESSAGES.pageInvalid)
      .default(DEFAULT_PAGE),
  })
  .refine(
    ({ scheduledFrom, scheduledTo }) =>
      scheduledFrom === undefined || scheduledTo === undefined || scheduledFrom <= scheduledTo,
    { path: ['scheduledTo'], message: VALIDATION_MESSAGES.dateRangeInvalid },
  );

export const cancellationQuerySchema = z.strictObject({
  orderNumber: z
    .string(VALIDATION_MESSAGES.orderNumberInvalid)
    .regex(POSITIVE_INTEGER_PATTERN, VALIDATION_MESSAGES.orderNumberInvalid)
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
