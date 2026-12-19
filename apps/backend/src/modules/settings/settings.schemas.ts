import { z } from 'zod';

import { timeToMinute } from '../../shared/time/business-calendar.js';
import { imageField } from '../catalog/index.js';
import { SETTINGS_LIMITS } from './settings.constants.js';

/** Messages shown to the end user (Spanish). */
const VALIDATION_MESSAGES = {
  timeInvalid: 'Usa el formato de hora HH:mm (por ejemplo 12:00).',
  dateInvalid: 'Usa el formato de fecha AAAA-MM-DD.',
  weekdayInvalid: 'El día de la semana debe estar entre 0 (domingo) y 6 (sábado).',
  weekDaysCount: 'Debes enviar el horario de los 7 días de la semana.',
  weekDaysUnique: 'Cada día de la semana debe aparecer una sola vez.',
  rangeInvalid: 'La hora de cierre debe ser posterior a la hora de apertura.',
  timesRequired: 'Indica la hora de apertura y de cierre cuando el negocio abre.',
  noteMax: `Máximo ${SETTINGS_LIMITS.noteMax} caracteres.`,
  ttlRange: `El tiempo para pagar debe estar entre ${SETTINGS_LIMITS.paymentWindowMin} y ${SETTINGS_LIMITS.paymentWindowMax} minutos.`,
  policyMin: `Escribe al menos ${SETTINGS_LIMITS.deliveryPolicyMin} caracteres.`,
  policyMax: `Máximo ${SETTINGS_LIMITS.deliveryPolicyMax} caracteres.`,
  instructionsRange: `Las instrucciones de pago deben tener entre ${SETTINGS_LIMITS.transferInstructionsMin} y ${SETTINGS_LIMITS.transferInstructionsMax} caracteres, o quedar vacías.`,
  fortuneNotesCount: `Escribe entre 1 y ${SETTINGS_LIMITS.fortuneNotesMax} frases.`,
  fortuneNoteRange: `Cada frase debe tener entre ${SETTINGS_LIMITS.fortuneNoteMin} y ${SETTINGS_LIMITS.fortuneNoteMax} caracteres.`,
  heroTitleRange: `El título debe tener entre ${SETTINGS_LIMITS.heroTitleMin} y ${SETTINGS_LIMITS.heroTitleMax} caracteres.`,
  heroTaglineRange: `La frase debe tener entre ${SETTINGS_LIMITS.heroTaglineMin} y ${SETTINGS_LIMITS.heroTaglineMax} caracteres.`,
  storePlaceRange: `El lugar debe tener entre ${SETTINGS_LIMITS.storePlaceMin} y ${SETTINGS_LIMITS.storePlaceMax} caracteres.`,
  storePlaceDetailMax: `Máximo ${SETTINGS_LIMITS.storePlaceDetailMax} caracteres.`,
  storeCityRange: `La ciudad debe tener entre ${SETTINGS_LIMITS.storeCityMin} y ${SETTINGS_LIMITS.storeCityMax} caracteres.`,
  socialHandleInvalid: `Escribe solo el usuario (letras, números, puntos o guiones bajos), máximo ${SETTINGS_LIMITS.socialHandleMax} caracteres.`,
  emptyUpdate: 'Debes enviar al menos un campo para actualizar.',
} as const;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const SOCIAL_HANDLE_PATTERN = new RegExp(`^[A-Za-z0-9._]{1,${SETTINGS_LIMITS.socialHandleMax}}$`);

/** A text between `min` and `max` characters once trimmed. */
const boundedText = (min: number, max: number, message: string) =>
  z.string().trim().min(min, message).max(max, message);

/** Optional text: blank clears it (null). */
const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((text) => text || null)
    .nullable();

/** A username with or without the leading "@"; blank hides the account (null). */
const socialHandleSchema = z
  .string()
  .trim()
  .transform((text) => text.replace(/^@/, ''))
  .refine(
    (handle) => handle === '' || SOCIAL_HANDLE_PATTERN.test(handle),
    VALIDATION_MESSAGES.socialHandleInvalid,
  )
  .transform((handle) => handle || null)
  .nullable();

export const timeOfDaySchema = z.string().regex(TIME_PATTERN, VALIDATION_MESSAGES.timeInvalid);

/** Real calendar date in `YYYY-MM-DD` (rejects 2026-02-30). */
export const localDateSchema = z
  .string()
  .regex(DATE_PATTERN, VALIDATION_MESSAGES.dateInvalid)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
  }, VALIDATION_MESSAGES.dateInvalid);

const weeklyDaySchema = z
  .strictObject({
    weekday: z.number().int().min(0, VALIDATION_MESSAGES.weekdayInvalid).max(6),
    isOpen: z.boolean(),
    opensAt: timeOfDaySchema,
    closesAt: timeOfDaySchema,
  })
  // Times are kept even when the day is closed (so reopening restores them), so the range
  // must always be valid. The database enforces the same rule.
  .refine((day) => timeToMinute(day.opensAt) < timeToMinute(day.closesAt), {
    message: VALIDATION_MESSAGES.rangeInvalid,
    path: ['closesAt'],
  });

export const updateWeeklyHoursSchema = z.strictObject({
  days: z
    .array(weeklyDaySchema)
    .length(7, VALIDATION_MESSAGES.weekDaysCount)
    .refine(
      (days) => new Set(days.map((day) => day.weekday)).size === 7,
      VALIDATION_MESSAGES.weekDaysUnique,
    ),
});

export const exceptionDateParamSchema = z.object({ date: localDateSchema });

export const upsertExceptionSchema = z
  .strictObject({
    isOpen: z.boolean(),
    opensAt: timeOfDaySchema.nullable().optional(),
    closesAt: timeOfDaySchema.nullable().optional(),
    note: z
      .string()
      .trim()
      .max(SETTINGS_LIMITS.noteMax, VALIDATION_MESSAGES.noteMax)
      .nullable()
      .optional(),
  })
  .superRefine((input, ctx) => {
    if (!input.isOpen) return;

    if (!input.opensAt || !input.closesAt) {
      ctx.addIssue({
        code: 'custom',
        message: VALIDATION_MESSAGES.timesRequired,
        path: ['opensAt'],
      });
      return;
    }

    if (timeToMinute(input.opensAt) >= timeToMinute(input.closesAt)) {
      ctx.addIssue({
        code: 'custom',
        message: VALIDATION_MESSAGES.rangeInvalid,
        path: ['closesAt'],
      });
    }
  });

export const updateBusinessSettingsSchema = z
  .strictObject({
    botEnabled: z.boolean().optional(),
    paymentWindowMinutes: z
      .number()
      .int()
      .min(SETTINGS_LIMITS.paymentWindowMin, VALIDATION_MESSAGES.ttlRange)
      .max(SETTINGS_LIMITS.paymentWindowMax, VALIDATION_MESSAGES.ttlRange)
      .optional(),
    deliveryPolicyText: z
      .string()
      .trim()
      .min(SETTINGS_LIMITS.deliveryPolicyMin, VALIDATION_MESSAGES.policyMin)
      .max(SETTINGS_LIMITS.deliveryPolicyMax, VALIDATION_MESSAGES.policyMax)
      .optional(),
    // Blank clears them: the bot then says the team will send how to pay.
    transferInstructions: z
      .string()
      .trim()
      .refine(
        (text) =>
          text === '' ||
          (text.length >= SETTINGS_LIMITS.transferInstructionsMin &&
            text.length <= SETTINGS_LIMITS.transferInstructionsMax),
        VALIDATION_MESSAGES.instructionsRange,
      )
      .transform((text) => text || null)
      .nullable()
      .optional(),
    // Public page: what the fortune cookie says next to the suggested product.
    fortuneNotes: z
      .array(
        z
          .string()
          .trim()
          .min(SETTINGS_LIMITS.fortuneNoteMin, VALIDATION_MESSAGES.fortuneNoteRange)
          .max(SETTINGS_LIMITS.fortuneNoteMax, VALIDATION_MESSAGES.fortuneNoteRange),
      )
      .min(1, VALIDATION_MESSAGES.fortuneNotesCount)
      .max(SETTINGS_LIMITS.fortuneNotesMax, VALIDATION_MESSAGES.fortuneNotesCount)
      .optional(),
    // Public page: the hero's texts and photos (an upload, the URL to keep, or null for a
    // catalog photo), where the shop is and its social accounts.
    heroTitle: boundedText(
      SETTINGS_LIMITS.heroTitleMin,
      SETTINGS_LIMITS.heroTitleMax,
      VALIDATION_MESSAGES.heroTitleRange,
    ).optional(),
    heroTagline: boundedText(
      SETTINGS_LIMITS.heroTaglineMin,
      SETTINGS_LIMITS.heroTaglineMax,
      VALIDATION_MESSAGES.heroTaglineRange,
    ).optional(),
    heroMainImage: imageField.optional(),
    heroLeftImage: imageField.optional(),
    heroRightImage: imageField.optional(),
    storePlace: boundedText(
      SETTINGS_LIMITS.storePlaceMin,
      SETTINGS_LIMITS.storePlaceMax,
      VALIDATION_MESSAGES.storePlaceRange,
    ).optional(),
    storePlaceDetail: optionalText(
      SETTINGS_LIMITS.storePlaceDetailMax,
      VALIDATION_MESSAGES.storePlaceDetailMax,
    ).optional(),
    storeCity: boundedText(
      SETTINGS_LIMITS.storeCityMin,
      SETTINGS_LIMITS.storeCityMax,
      VALIDATION_MESSAGES.storeCityRange,
    ).optional(),
    instagramHandle: socialHandleSchema.optional(),
    tiktokHandle: socialHandleSchema.optional(),
  })
  .refine((input) => Object.keys(input).length > 0, VALIDATION_MESSAGES.emptyUpdate);

export type UpdateWeeklyHoursInput = z.infer<typeof updateWeeklyHoursSchema>;
export type UpsertExceptionInput = z.infer<typeof upsertExceptionSchema>;
export type UpdateBusinessSettingsInput = z.infer<typeof updateBusinessSettingsSchema>;
