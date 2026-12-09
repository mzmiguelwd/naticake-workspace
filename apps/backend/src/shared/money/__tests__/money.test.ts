import { describe, expect, it } from 'vitest';

import { fromCents, roundMoney, toCents } from '../money.js';

describe('money', () => {
  it('converts between pesos and integer cents without floating-point drift', () => {
    expect(toCents(11_000)).toBe(1_100_000);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(fromCents(1_100_050)).toBe(11_000.5);
  });

  it('rounds amounts to two decimals', () => {
    expect(roundMoney(9999.999)).toBe(10_000);
    expect(roundMoney(3 * 3_666.67)).toBe(11_000.01);
  });
});
