import { z } from 'zod';

import { MAX_PAGE } from '../../shared/http/pagination.js';
import { phoneSchema } from '../../shared/phone/phone-schema.js';
import { CUSTOMER_NAME_MAX_LENGTH, SEARCH_MAX_LENGTH } from './customers.constants.js';

/** Messages shown to the end user (Spanish). */
const VALIDATION_MESSAGES = {
  nameType: 'El nombre debe ser texto.',
  nameTooLong: `El nombre no puede superar los ${CUSTOMER_NAME_MAX_LENGTH} caracteres.`,
  searchType: 'La búsqueda debe ser texto.',
  searchTooLong: `La búsqueda no puede superar los ${SEARCH_MAX_LENGTH} caracteres.`,
  pageInvalid: 'La página debe ser un entero mayor o igual a 1.',
} as const;

const DEFAULT_PAGE = 1;

export const phoneParamSchema = z.object({ phone: phoneSchema });

/** A blank name carries no information, so it is stored as null. */
export const findOrCreateCustomerSchema = z.object({
  phone: phoneSchema,
  name: z
    .string(VALIDATION_MESSAGES.nameType)
    .trim()
    .max(CUSTOMER_NAME_MAX_LENGTH, VALIDATION_MESSAGES.nameTooLong)
    .nullish()
    .transform((name) => name || null),
});

export const searchCustomersQuerySchema = z.object({
  search: z
    .string(VALIDATION_MESSAGES.searchType)
    .trim()
    .max(SEARCH_MAX_LENGTH, VALIDATION_MESSAGES.searchTooLong)
    .optional()
    .transform((value) => value || undefined),
  page: z.coerce
    .number(VALIDATION_MESSAGES.pageInvalid)
    .int(VALIDATION_MESSAGES.pageInvalid)
    .min(1, VALIDATION_MESSAGES.pageInvalid)
    .max(MAX_PAGE, VALIDATION_MESSAGES.pageInvalid)
    .default(DEFAULT_PAGE),
});

const REASON_MAX_LENGTH = 300;

export const updateCustomerSchema = z
  .strictObject({
    name: z
      .string(VALIDATION_MESSAGES.nameType)
      .trim()
      .max(CUSTOMER_NAME_MAX_LENGTH, VALIDATION_MESSAGES.nameTooLong)
      .nullable()
      .optional()
      .transform((value) => (value === '' ? null : value)),
    phone: phoneSchema.optional(),
    reason: z
      .string('El motivo debe ser texto.')
      .trim()
      .max(REASON_MAX_LENGTH, `El motivo admite hasta ${REASON_MAX_LENGTH} caracteres.`)
      .nullable()
      .optional()
      .transform((value) => value || null),
  })
  .refine((data) => data.name !== undefined || data.phone !== undefined, {
    message: 'Debes enviar al menos el nombre o el teléfono para actualizar.',
  });

export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
