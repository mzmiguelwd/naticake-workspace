import { z } from 'zod';

import { httpErrors } from '../../shared/errors/app-error.js';
import { DELIVERY_METHODS, ORDER_STATUSES } from './orders.constants.js';
import type { ListOrdersQuery } from './orders.types.js';

const statusSchema = z.enum(ORDER_STATUSES);
const deliveryMethodSchema = z.enum(DELIVERY_METHODS);
const statusesSchema = z.preprocess(
  (value) => (value === undefined ? undefined : Array.isArray(value) ? value : [value]),
  z.array(statusSchema).min(1).max(ORDER_STATUSES.length).optional(),
);
const dateSchema = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

const listOrdersQuerySchema = z
  .object({
    status: statusesSchema,
    deliveryMethod: deliveryMethodSchema.optional(),
    scheduledFrom: dateSchema.optional(),
    scheduledTo: dateSchema.optional(),
    search: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .refine((value) => /\d/.test(value), 'La búsqueda debe incluir un número')
      .optional(),
    page: z.coerce.number().int().min(1).max(100_000).default(1),
  })
  .strict()
  .refine(
    ({ scheduledFrom, scheduledTo }) =>
      scheduledFrom === undefined ||
      scheduledTo === undefined ||
      scheduledFrom <= scheduledTo,
    {
      path: ['scheduledTo'],
      message: 'La fecha final debe ser posterior o igual a la fecha inicial',
    },
  );

export function validateListOrdersQuery(input: unknown): ListOrdersQuery {
  const result = listOrdersQuerySchema.safeParse(input);
  if (!result.success) {
    throw httpErrors.unprocessable(
      'VALIDATION_ERROR',
      'Los filtros de pedidos no son válidos',
      result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'query',
        message: issue.message,
      })),
    );
  }

  const { status, ...query } = result.data;
  return { ...query, statuses: status };
}
