import { describe, expect, it } from 'vitest';

import { formatBogotaDate, formatCop, formatMinutes, getPresetRange } from '../metrics.utils';

describe('metrics.utils', () => {
  it('formats dates in America/Bogota timezone', () => {
    // 2026-11-29T02:00:00Z is still 2026-11-28 21:00 in Bogota (-05:00)
    const utcLateNight = new Date('2026-11-29T02:00:00.000Z');
    expect(formatBogotaDate(utcLateNight)).toBe('2026-11-28');
  });

  it('computes day, week, and current month preset ranges', () => {
    const now = new Date('2026-11-28T16:00:00.000Z');

    expect(getPresetRange('day', now)).toEqual({
      from: '2026-11-28',
      to: '2026-11-28',
    });

    expect(getPresetRange('week', now)).toEqual({
      from: '2026-11-23',
      to: '2026-11-28',
    });

    expect(getPresetRange('month', now)).toEqual({
      from: '2026-11-01',
      to: '2026-11-28',
    });
  });

  it('formats COP currency values safely', () => {
    expect(formatCop('25000')).toMatch(/25\.000/);
    expect(formatCop('invalid')).toMatch(/0/);
  });

  it('formats preparation minutes and null values', () => {
    expect(formatMinutes(32.45)).toBe('32.5 min');
    expect(formatMinutes(null)).toBe('—');
  });
});
