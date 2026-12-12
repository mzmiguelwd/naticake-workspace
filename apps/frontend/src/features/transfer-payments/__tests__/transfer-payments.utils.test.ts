import { describe, expect, it } from 'vitest';

import { isValidRejectReason, parseConfirmAmount } from '../transfer-payments.utils';

describe('parseConfirmAmount', () => {
  it('reads amounts as people type them in COP', () => {
    expect(parseConfirmAmount('33000', 33000)).toBe(33000);
    expect(parseConfirmAmount('33.000', 33000)).toBe(33000);
    expect(parseConfirmAmount(' 20 000 ', 33000)).toBe(20000);
  });

  it('refuses zero, text and anything above the order balance', () => {
    expect(parseConfirmAmount('0', 33000)).toBeNull();
    expect(parseConfirmAmount('abc', 33000)).toBeNull();
    expect(parseConfirmAmount('33001', 33000)).toBeNull();
  });
});

describe('isValidRejectReason', () => {
  it('needs 5 to 200 characters once trimmed', () => {
    expect(isValidRejectReason('   no  ')).toBe(false);
    expect(isValidRejectReason('Monto distinto')).toBe(true);
    expect(isValidRejectReason('x'.repeat(201))).toBe(false);
  });
});
