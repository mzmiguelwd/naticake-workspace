import { describe, expect, it } from 'vitest';

import { normalizePhone } from '../normalize-phone.js';

describe('normalizePhone', () => {
  it.each(['+57 300 123 4567', '573001234567', '  +57 300 123 4567  '])('normalizes %s', (value) =>
    expect(normalizePhone(value)).toBe('573001234567'),
  );

  it.each(['12345678', '123456789012345'])('accepts boundary %s', (value) =>
    expect(normalizePhone(value)).toBe(value),
  );

  it.each([
    '1234567',
    '1234567890123456',
    '0012345678',
    'abc12345678',
    '12+345678',
    '+12-345678',
    '12(345)678',
    '12345678 ext 1',
    '１２３４５６７８',
    '12\t345678',
  ])('rejects %s', (value) => expect(normalizePhone(value)).toBeNull());
});
