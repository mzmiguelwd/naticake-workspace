import { describe, expect, it } from 'vitest';
import { cancelOrderSchema, cancellationQuerySchema } from './orders.schemas.js';
describe('HU-12 validation', () => {
  it.each([
    { reason: '' },
    { reason: '     ' },
    { reason: 'abcd' },
    { reason: 'x'.repeat(201) },
    { reason: 42 },
    {},
    { reason: 'Motivo válido', isTest: true },
    ...['true', 1, null].map((refundConfirmed) => ({ reason: 'Motivo válido', refundConfirmed })),
  ])('rejects %j', (body) => expect(cancelOrderSchema.safeParse(body).success).toBe(false));
  it.each([5, 200])('accepts trimmed %i character boundary', (length) =>
    expect(cancelOrderSchema.parse({ reason: `  ${'a'.repeat(length)}  ` }).reason).toHaveLength(
      length,
    ),
  );
  it.each(['0', '-1', '1.5', '1e3', '2147483648', ''])('rejects order number %s', (orderNumber) =>
    expect(cancellationQuerySchema.safeParse({ orderNumber }).success).toBe(false),
  );
  it('rejects client scope query', () =>
    expect(cancellationQuerySchema.safeParse({ orderNumber: '12', isTest: 'true' }).success).toBe(
      false,
    ));
});
