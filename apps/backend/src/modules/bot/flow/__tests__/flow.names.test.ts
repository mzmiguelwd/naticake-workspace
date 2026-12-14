import { describe, expect, it } from 'vitest';

import {
  buttonName,
  isLikelyName,
  looksLikeNameAnswer,
  MAX_CUSTOMER_NAME_LENGTH,
  normalizeName,
} from '../flow.names.js';

describe('flow names', () => {
  it('tells names apart from dots, emojis and numbers', () => {
    expect(isLikelyName('Ana')).toBe(true);
    expect(isLikelyName('José María')).toBe(true);
    expect(isLikelyName('.')).toBe(false);
    expect(isLikelyName('🍪✨')).toBe(false);
    expect(isLikelyName('3001234')).toBe(false);
    expect(isLikelyName(null)).toBe(false);
  });

  it('normalizes spaces and caps the length', () => {
    expect(normalizeName('  Ana   María ')).toBe('Ana María');
    expect(normalizeName('x'.repeat(80))).toHaveLength(MAX_CUSTOMER_NAME_LENGTH);
    expect(normalizeName('...')).toBeNull();
  });

  it('leaves questions and long messages out of the name answer', () => {
    expect(looksLikeNameAnswer('Laura Gómez')).toBe(true);
    expect(looksLikeNameAnswer('¿Cuánto vale el domicilio?')).toBe(false);
    expect(looksLikeNameAnswer('hola quería saber si hacen envíos a Jamundí')).toBe(false);
  });

  it('shortens long names to fit a WhatsApp button', () => {
    expect(buttonName('Miguel')).toBe('Miguel');
    expect(buttonName('Maria Fernanda Rodriguez')).toBe('Maria Fernanda…');
    expect(`Usar ${buttonName('Maria Fernanda Rodriguez')}`.length).toBeLessThanOrEqual(20);
  });
});
