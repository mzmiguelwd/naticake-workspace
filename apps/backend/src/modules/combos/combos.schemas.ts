import { z } from 'zod';

import {
  COMBO_DESCRIPTION_MAX_LENGTH,
  COMBO_MAX_DISCOUNT,
  COMBO_NAME_MAX_LENGTH,
} from './combos.constants.js';

const optionalDescription = z.preprocess(
  (value) => (typeof value === 'string' && !value.trim() ? null : value),
  z
    .string()
    .trim()
    .max(
      COMBO_DESCRIPTION_MAX_LENGTH,
      `La descripción admite hasta ${COMBO_DESCRIPTION_MAX_LENGTH} caracteres.`,
    )
    .nullable()
    .optional(),
);

export const comboIdParamSchema = z.object({
  id: z.uuid('El identificador del combo no es válido.'),
});

export const listCombosQuerySchema = z.strictObject({
  onlyActive: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});

export const createComboSchema = z.strictObject({
  name: z
    .string('El nombre del combo es obligatorio.')
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(COMBO_NAME_MAX_LENGTH, `El nombre admite hasta ${COMBO_NAME_MAX_LENGTH} caracteres.`),
  description: optionalDescription,
  discountAmount: z
    .number('El valor del descuento debe ser un número.')
    .positive('El descuento debe ser mayor a cero.')
    .max(COMBO_MAX_DISCOUNT, `El descuento máximo permitido es ${COMBO_MAX_DISCOUNT}.`)
    .multipleOf(0.01, 'El descuento admite máximo dos decimales.'),
  isActive: z.boolean().default(true),
});

export const updateComboSchema = z
  .strictObject({
    name: z
      .string('El nombre debe ser texto.')
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(COMBO_NAME_MAX_LENGTH, `El nombre admite hasta ${COMBO_NAME_MAX_LENGTH} caracteres.`)
      .optional(),
    description: optionalDescription,
    discountAmount: z
      .number('El valor del descuento debe ser un número.')
      .positive('El descuento debe ser mayor a cero.')
      .max(COMBO_MAX_DISCOUNT, `El descuento máximo permitido es ${COMBO_MAX_DISCOUNT}.`)
      .multipleOf(0.01, 'El descuento admite máximo dos decimales.')
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar.',
  });

export type ListCombosQuery = z.infer<typeof listCombosQuerySchema>;
export type CreateComboInput = z.infer<typeof createComboSchema>;
export type UpdateComboInput = z.infer<typeof updateComboSchema>;
