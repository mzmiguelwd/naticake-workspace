import { z } from 'zod';

import { phoneSchema } from '../../shared/phone/phone-schema.js';
import { LABEL_MAX_LENGTH } from './test-phones.constants.js';

export const testPhoneParamsSchema = z.object({ phone: phoneSchema });

/** Messages shown to the end user (Spanish). */
const VALIDATION_MESSAGES = {
  labelType: 'La etiqueta debe ser texto.',
  labelTooLong: `La etiqueta admite hasta ${LABEL_MAX_LENGTH} caracteres.`,
} as const;

/** A blank label carries no information, so it is stored as null. */
const labelSchema = z
  .string(VALIDATION_MESSAGES.labelType)
  .trim()
  .max(LABEL_MAX_LENGTH, VALIDATION_MESSAGES.labelTooLong)
  .transform((label) => label || null)
  .nullable();

export const createTestPhoneSchema = z.strictObject({
  phone: phoneSchema,
  label: labelSchema.optional(),
});

export const updateTestPhoneSchema = z.strictObject({ label: labelSchema });
