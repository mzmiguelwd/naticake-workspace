import { describe, expect, it } from 'vitest';

import { maskPhone, sanitizeLogValue } from '../mask.js';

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

  it('masks a phone embedded in a path', () => {
    expect(sanitizeLogValue({ path: '/customers/573001234567' })).toEqual({
      path: '/customers/********4567',
    });
  });

  it('does not touch short numbers such as order numbers', () => {
    expect(sanitizeLogValue('order 12345 and 123456789')).toBe('order 12345 and 123456789');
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

describe('bounded log sanitation', () => {
  it('does not return unsanitized deep or cyclic objects', () => {
    const cyclic: Record<string, unknown> = { phone: '573001234567' };
    cyclic.self = cyclic;
    const raw = JSON.stringify(sanitizeLogValue(cyclic));
    expect(raw).not.toContain('573001234567');
    expect(raw).toContain('[TRUNCATED]');
  });
  it('preserves internal UUIDs and masks formatted phone text', () => {
    const id = 'b31f63b2-44ec-4f18-a282-123456789012';
    expect(sanitizeLogValue(id, 'requestId')).toBe(id);
    expect(sanitizeLogValue('Call +57 300 123 4567')).toBe('Call ********4567');
  });
});

describe('phone recognition policy', () => {
  it.each([
    '2026-10-23 16:30:00',
    '2026-10-23T16:30:00.000Z',
    '16:30:00',
    'order 123456789012',
    'id b31f63b2-44ec-4f18-a282-123456789012',
    'id b31f63b2-44ec-4f18-a282-573001234567',
    '1234567890',
    '1234567890123456',
  ])('preserves ambiguous or technical text: %s', (text) => {
    expect(sanitizeLogValue(text)).toBe(text);
  });
  it.each([
    'Call +57 300 123 4567',
    'Call 57 300 123 4567',
    'Call 573001234567',
    'Call 3001234567',
    'Call 300 123 4567',
  ])('masks supported phones: %s', (text) => {
    expect(sanitizeLogValue(text)).toMatch(/^Call \*+4567$/);
  });
  it('uses field semantics for ambiguous and numeric phones', () => {
    expect(sanitizeLogValue({ phone: '123456789012', customerPhone: 573001234567 })).toEqual({
      phone: '********9012',
      customerPhone: '********4567',
    });
  });
  it('omits phone-like dynamic keys while preserving ordinary property names', () => {
    const value = sanitizeLogValue({
      '573001234567': 'private context',
      '+57 300 123 4567': 'private context',
      'customer 573001234567': 'private context',
      orderNumber: 123456789012,
      'b31f63b2-44ec-4f18-a282-123456789012': 'technical',
    });
    expect(value).toEqual({
      orderNumber: 123456789012,
      'b31f63b2-44ec-4f18-a282-123456789012': 'technical',
    });
    expect(JSON.stringify(value)).not.toContain('private context');
  });
});
