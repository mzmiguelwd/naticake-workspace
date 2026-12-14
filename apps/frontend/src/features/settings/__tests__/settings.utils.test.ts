import { describe, expect, it } from 'vitest';

import type { BusinessSettings } from '../settings.types';
import {
  botSettingsChanges,
  buildExceptionInput,
  formatLongDate,
  formatShortDate,
  formatTime12h,
  formatWindow,
  isValidRange,
  parseFortuneNotes,
  todayInBusinessZone,
} from '../settings.utils';

describe('settings utils', () => {
  it('formats times in the Colombian 12-hour style', () => {
    expect(formatTime12h('12:00')).toBe('12:00 m.');
    expect(formatTime12h('18:30')).toBe('6:30 p. m.');
    expect(formatTime12h('09:15')).toBe('9:15 a. m.');
    expect(formatTime12h('00:00')).toBe('12:00 a. m.');
  });

  it('formats opening windows and closed days', () => {
    expect(formatWindow(true, '12:00', '18:00')).toBe('12:00 m. – 6:00 p. m.');
    expect(formatWindow(false, '12:00', '18:00')).toBe('Cerrado');
    expect(formatWindow(true, null, null)).toBe('Cerrado');
  });

  it('formats local dates without shifting the day', () => {
    expect(formatLongDate('2026-12-24')).toMatch(/^Jueves,? 24 de diciembre$/);
    // Only the weekday is capitalized: never "De Dic.".
    expect(formatShortDate('2026-12-24')).toMatch(/^Jue\.?,? 24 de dic\.?$/);
  });

  it('computes today in Bogota even when UTC is already the next day', () => {
    // 2026-12-07T03:00Z is still Sunday 2026-12-06 at 22:00 in Bogota.
    expect(todayInBusinessZone(new Date('2026-12-07T03:00:00Z'))).toBe('2026-12-06');
  });

  it('compares HH:mm ranges', () => {
    expect(isValidRange('12:00', '18:00')).toBe(true);
    expect(isValidRange('18:00', '12:00')).toBe(false);
    expect(isValidRange('12:00', '12:00')).toBe(false);
  });
});

describe('botSettingsChanges', () => {
  const saved: BusinessSettings = {
    botEnabled: true,
    paymentWindowMinutes: 30,
    deliveryPolicyText: 'Domicilio según la zona.',
    transferInstructions: null,
    fortuneNotes: ['Se vale pedir dos.'],
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
  const same = {
    botEnabled: true,
    ttl: '30',
    policy: 'Domicilio según la zona.',
    instructions: '',
  };

  it('sends only what changed', () => {
    expect(botSettingsChanges(saved, same).isDirty).toBe(false);
    expect(botSettingsChanges(saved, { ...same, botEnabled: false, ttl: '45' }).changes).toEqual({
      botEnabled: false,
      paymentWindowMinutes: 45,
    });
  });

  it('saves trimmed transfer instructions and clears them when left blank', () => {
    expect(
      botSettingsChanges(saved, { ...same, instructions: '  Nequi 300 000 0000  ' }).changes,
    ).toEqual({ transferInstructions: 'Nequi 300 000 0000' });
    const withInstructions = { ...saved, transferInstructions: 'Nequi 300 000 0000' };
    expect(botSettingsChanges(withInstructions, { ...same, instructions: '  ' }).changes).toEqual({
      transferInstructions: null,
    });
    expect(botSettingsChanges(saved, { ...same, instructions: 'Nequi' })).toMatchObject({
      instructionsInvalid: true,
      isDirty: false,
    });
  });

  it('flags out-of-range values and leaves them out', () => {
    const result = botSettingsChanges(saved, { ...same, ttl: '5', policy: 'Hola' });
    expect(result).toMatchObject({ ttlInvalid: true, policyInvalid: true, isDirty: false });
  });
});

describe('buildExceptionInput', () => {
  it('drops the hours of a closed day and blank notes', () => {
    expect(
      buildExceptionInput({
        date: '2026-12-24',
        isOpen: false,
        opensAt: '12:00',
        closesAt: '18:00',
        note: ' ',
      }),
    ).toEqual({ isOpen: false, opensAt: null, closesAt: null, note: null });
  });
});

describe('parseFortuneNotes', () => {
  it('reads one note per line and skips blank lines', () => {
    expect(parseFortuneNotes('  Se vale pedir dos. \n\nHoy la tentación gana.\n')).toEqual({
      notes: ['Se vale pedir dos.', 'Hoy la tentación gana.'],
      valid: true,
    });
  });

  it('rejects no notes, a note too short or long, and more than twelve', () => {
    expect(parseFortuneNotes('   ').valid).toBe(false);
    expect(parseFortuneNotes('Ok').valid).toBe(false);
    expect(parseFortuneNotes('x'.repeat(81)).valid).toBe(false);
    expect(
      parseFortuneNotes(Array.from({ length: 13 }, () => 'Se vale pedir dos.').join('\n')).valid,
    ).toBe(false);
  });
});
