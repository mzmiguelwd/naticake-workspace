import { z } from 'zod';
export const orderIdSchema = z.uuid('El identificador del pedido no es válido');
export const cancellationQuerySchema = z.strictObject({
  orderNumber: z
    .string()
    .regex(/^[1-9]\d*$/, 'Introduce un número de pedido válido')
    .transform(Number)
    .pipe(z.number().int().max(2147483647)),
});
export const cancelOrderSchema = z.strictObject({
  reason: z
    .string('El motivo debe ser texto')
    .trim()
    .min(5, 'El motivo debe tener al menos 5 caracteres')
    .max(200, 'El motivo admite hasta 200 caracteres'),
  refundConfirmed: z.boolean().optional(),
});
