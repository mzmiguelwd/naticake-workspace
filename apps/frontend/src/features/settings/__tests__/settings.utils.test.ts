import { describe, expect, it } from 'vitest';

import {
  formatLongDate,
  formatShortDate,
  formatTime12h,
  formatWindow,
  isValidRange,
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
    expect(formatShortDate('2026-12-24')).toContain('24');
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
