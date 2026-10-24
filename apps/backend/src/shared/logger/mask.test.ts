import { describe, expect, it } from 'vitest';
import { sanitizeLogValue } from './mask.js';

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
    'local 3001234567',
  ])('preserves ambiguous or technical text: %s', (text) => {
    expect(sanitizeLogValue(text)).toBe(text);
  });
  it.each(['Call +57 300 123 4567', 'Call 57 300 123 4567', 'Call 573001234567'])(
    'masks supported international phones: %s',
    (text) => {
      expect(sanitizeLogValue(text)).toBe('Call ********4567');
    },
  );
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
