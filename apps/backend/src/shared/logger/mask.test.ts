import { describe, expect, it } from 'vitest';
import { maskPhone, sanitizeLogValue } from './mask.js';

describe('maskPhone', () => {
  it('keeps only the last 4 digits', () => {
    expect(maskPhone('573001234567')).toBe('********4567');
  });

  it('drops formatting characters', () => {
    expect(maskPhone('+57 300 123 4567')).toBe('********4567');
  });

  it('returns a fixed mask when there are no digits', () => {
    expect(maskPhone('abc')).toBe('****');
  });
});

describe('sanitizeLogValue', () => {
  it('masks any string under a phone-like key', () => {
    expect(sanitizeLogValue({ customerPhone: '573001234567', wa_id: '573001234567' })).toEqual({
      customerPhone: '********4567',
      wa_id: '********4567',
    });
  });

  it('masks long digit runs inside free text', () => {
    expect(sanitizeLogValue('call 573001234567 now')).toBe('call ********4567 now');
  });

  it('masks a phone embedded in a path', () => {
    expect(sanitizeLogValue({ path: '/customers/573001234567' })).toEqual({
      path: '/customers/********4567',
    });
  });

  it('does not touch short numbers such as order numbers', () => {
    expect(sanitizeLogValue('order 12345 and 123456789')).toBe('order 12345 and 123456789');
  });

  it('masks 10 digits but not part of a longer run', () => {
    expect(sanitizeLogValue('1234567890')).toBe('******7890');
    expect(sanitizeLogValue('1234567890123456')).toBe('1234567890123456');
  });

  it('walks nested objects and arrays', () => {
    const result = sanitizeLogValue({
      customer: { phone: '573001234567' },
      list: ['573001234567', 'ok'],
    });
    expect(result).toEqual({
      customer: { phone: '********4567' },
      list: ['********4567', 'ok'],
    });
  });

  it('does not mutate its input', () => {
    const input = { phone: '573001234567' };
    sanitizeLogValue(input);
    expect(input.phone).toBe('573001234567');
  });
});
