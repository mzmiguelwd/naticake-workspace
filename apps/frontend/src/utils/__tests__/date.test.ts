import { describe, expect, it } from 'vitest';

import { bogotaDateKey, formatBogotaTime } from '../date';

describe('Bogota date helpers', () => {
  it('uses the Bogota calendar day, not the device one', () => {
    // 02:30 UTC on the 28th is still the 27th in Bogota (UTC-5).
    expect(bogotaDateKey(new Date('2026-11-28T02:30:00Z'))).toBe('2026-11-27');
    expect(bogotaDateKey(new Date('2026-11-28T05:00:00Z'))).toBe('2026-11-28');
  });

  it('formats the time of day in Bogota', () => {
    expect(formatBogotaTime('2026-12-08T20:41:00Z')).toMatch(/^3:41\s?p\.\s?m\.$/u);
  });
});
