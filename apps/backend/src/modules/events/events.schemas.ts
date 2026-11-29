import { z } from 'zod';

import { imageField } from '../catalog/catalog.schemas.js';
import { EVENT_LIMITS } from './events.constants.js';

/** Messages shown to the end user (Spanish). */
const VALIDATION_MESSAGES = {
  idInvalid: 'El identificador del evento no es válido.',
  nameMin: 'El nombre debe tener al menos 2 caracteres.',
  nameMax: `Máximo ${EVENT_LIMITS.nameMax} caracteres.`,
  locationMin: 'La ubicación debe tener al menos 2 caracteres.',
  locationMax: `Máximo ${EVENT_LIMITS.locationMax} caracteres.`,
  notesMax: `Máximo ${EVENT_LIMITS.notesMax} caracteres.`,
  invalidDateRange: 'La fecha de finalización debe ser posterior a la fecha de inicio.',
  emptyUpdate: 'Debes enviar al menos un campo para actualizar.',
} as const;

export const eventStatusSchema = z.enum(['ACTIVE', 'CLOSED']);

export const eventIdParamSchema = z.object({
  id: z.uuid(VALIDATION_MESSAGES.idInvalid),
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
  .strictObject({
    name: z
      .string()
      .trim()
      .min(2, VALIDATION_MESSAGES.nameMin)
      .max(EVENT_LIMITS.nameMax, VALIDATION_MESSAGES.nameMax),
    location: z
      .string()
      .trim()
      .min(2, VALIDATION_MESSAGES.locationMin)
      .max(EVENT_LIMITS.locationMax, VALIDATION_MESSAGES.locationMax),
    notes: z
      .string()
      .trim()
      .max(EVENT_LIMITS.notesMax, VALIDATION_MESSAGES.notesMax)
      .nullable()
      .optional()
      .transform((value) => value || null),
    image: imageField.optional(),
    imageUrl: imageField.optional(),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    status: eventStatusSchema.default('ACTIVE'),
  })
  .refine((data) => data.endsAt > data.startsAt, {
    message: VALIDATION_MESSAGES.invalidDateRange,
    path: ['endsAt'],
  })
  .transform(({ image, imageUrl, ...event }) => ({
    ...event,
    image: image !== undefined ? image : (imageUrl ?? null),
  }));

export const updateEventSchema = z
  .strictObject({
    name: z
      .string()
      .trim()
      .min(2, VALIDATION_MESSAGES.nameMin)
      .max(EVENT_LIMITS.nameMax, VALIDATION_MESSAGES.nameMax)
      .optional(),
    location: z
      .string()
      .trim()
      .min(2, VALIDATION_MESSAGES.locationMin)
      .max(EVENT_LIMITS.locationMax, VALIDATION_MESSAGES.locationMax)
      .optional(),
    notes: z
      .string()
      .trim()
      .max(EVENT_LIMITS.notesMax, VALIDATION_MESSAGES.notesMax)
      .nullable()
      .transform((value) => (value === '' ? null : value))
      .optional(),
    image: imageField.optional(),
    imageUrl: imageField.optional(),
    startsAt: z.coerce.date().optional(),
    endsAt: z.coerce.date().optional(),
    status: eventStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: VALIDATION_MESSAGES.emptyUpdate,
  })
  .transform(({ image, imageUrl, ...changes }) => ({
    ...changes,
    ...(image !== undefined || imageUrl !== undefined
      ? { image: image !== undefined ? image : imageUrl }
      : {}),
  }));

export const updateEventStatusSchema = z.strictObject({
  status: eventStatusSchema,
});

export type EventStatusInput = z.infer<typeof eventStatusSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
