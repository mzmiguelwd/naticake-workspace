import { z } from 'zod';
import { normalizePhone } from '../../shared/phone/normalize-phone.js';

export const customerInputSchema = z.object({
  phone: z.string('El teléfono debe ser texto').transform(normalizePhone),
  // Whitespace-only values convey no name. Preserve meaningful names verbatim.
  name: z
    .string('El nombre debe ser texto')
    .nullable()
    .optional()
    .transform((name) => (name?.trim() ? name : null)),
});
