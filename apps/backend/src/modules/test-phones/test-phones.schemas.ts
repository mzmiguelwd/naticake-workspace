import { z } from 'zod';
import { normalizePhone } from '../../shared/phone/normalize-phone.js';

export const phoneSchema = z
  .string('El teléfono debe ser texto')
  .max(100, 'Teléfono demasiado largo')
  .transform(normalizePhone);
const labelSchema = z
  .string('La etiqueta debe ser texto')
  .trim()
  .max(100, 'La etiqueta admite hasta 100 caracteres')
  .transform((label) => label || null)
  .nullable();
export const createTestPhoneSchema = z.strictObject({
  phone: phoneSchema,
  label: labelSchema.optional(),
});
export const updateTestPhoneSchema = z.strictObject({ label: labelSchema });
