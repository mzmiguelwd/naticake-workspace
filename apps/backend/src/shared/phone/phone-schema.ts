import { z } from 'zod';

import { normalizePhone } from './normalize-phone.js';

const PHONE_INPUT_MAX_LENGTH = 100;

/** Messages shown to the end user (Spanish). */
const PHONE_MESSAGES = {
  type: 'El teléfono debe ser texto.',
  tooLong: 'El teléfono es demasiado largo.',
  invalid:
    'Indica un teléfono internacional de 8 a 15 dígitos, con indicativo del país, dígitos, espacios y un "+" inicial opcional.',
} as const;

/** Accepts any common phone format and yields E.164 without "+" (8 to 15 digits). */
export const phoneSchema = z
  .string(PHONE_MESSAGES.type)
  .max(PHONE_INPUT_MAX_LENGTH, PHONE_MESSAGES.tooLong)
  .transform((value, ctx) => {
    const phone = normalizePhone(value);

    if (phone === null) {
      ctx.addIssue({ code: 'custom', message: PHONE_MESSAGES.invalid });
      return z.NEVER;
    }

    return phone;
  });
