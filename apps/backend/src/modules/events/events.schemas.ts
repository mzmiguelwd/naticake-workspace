import { z } from 'zod';

import { EVENT_LIMITS, EVENT_MESSAGES } from './events.constants.js';

export const eventStatusSchema = z.enum(['ACTIVE', 'CLOSED']);

export const eventIdParamSchema = z.object({
  id: z.string().trim().min(1, 'El identificador del evento es obligatorio.'),
});

export const listEventsQuerySchema = z.object({
  status: eventStatusSchema.optional(),
  /** When true, returns only ACTIVE events (useful for the POS selector). */
  onlyActive: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});

export const createEventSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(EVENT_LIMITS.nameMax, `Máximo ${EVENT_LIMITS.nameMax} caracteres.`),
    location: z
      .string()
      .trim()
      .min(2, 'La ubicación debe tener al menos 2 caracteres.')
      .max(EVENT_LIMITS.locationMax, `Máximo ${EVENT_LIMITS.locationMax} caracteres.`),
    notes: z
      .string()
      .trim()
      .max(EVENT_LIMITS.notesMax, `Máximo ${EVENT_LIMITS.notesMax} caracteres.`)
      .nullable()
      .optional()
      .transform((value) => value || null),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    status: eventStatusSchema.default('ACTIVE'),
  })
  .refine((data) => data.endsAt > data.startsAt, {
    message: EVENT_MESSAGES.invalidDateRange,
    path: ['endsAt'],
  });

export const updateEventSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(EVENT_LIMITS.nameMax, `Máximo ${EVENT_LIMITS.nameMax} caracteres.`)
      .optional(),
    location: z
      .string()
      .trim()
      .min(2, 'La ubicación debe tener al menos 2 caracteres.')
      .max(EVENT_LIMITS.locationMax, `Máximo ${EVENT_LIMITS.locationMax} caracteres.`)
      .optional(),
    notes: z
      .string()
      .trim()
      .max(EVENT_LIMITS.notesMax, `Máximo ${EVENT_LIMITS.notesMax} caracteres.`)
      .nullable()
      .optional()
      .transform((value) => (value === '' ? null : value)),
    startsAt: z.coerce.date().optional(),
    endsAt: z.coerce.date().optional(),
    status: eventStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar.',
  });

export const updateEventStatusSchema = z.object({
  status: eventStatusSchema,
});

export type EventStatusInput = z.infer<typeof eventStatusSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
