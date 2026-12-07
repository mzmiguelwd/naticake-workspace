import { describe, expect, it } from 'vitest';

import {
  type BusinessSchedule,
  localDateTimeToInstant,
} from '../../../shared/time/business-calendar.js';
import { availableDays, availableSlots } from '../flow/slots.js';

// Monday-Saturday 12:00-18:00, Sunday closed, Wednesday 2026-12-09 closed by exception.
const schedule: BusinessSchedule = {
  weekly: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
    weekday,
    isOpen: weekday !== 0,
    opensAtMinute: 720,
    closesAtMinute: 1080,
  })),
  exceptions: [
    { date: '2026-12-09', isOpen: false, opensAtMinute: null, closesAtMinute: null, note: null },
  ],
};

const at = (date: string, hour: number, minute = 0) =>
  localDateTimeToInstant(date, hour * 60 + minute);

describe('availableDays', () => {
  it('starts today when there is still time, skipping closed days', () => {
    const days = availableDays(schedule, at('2026-12-07', 16, 13), 40, { maxDays: 4 });

    expect(days.map((day) => day.date)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-10',
      '2026-12-11',
    ]);
    expect(days[0]?.firstSlotMinute).toBe(17 * 60); // 16:13 + 40 = 16:53 → 17:00
    expect(days[1]?.firstSlotMinute).toBe(12 * 60);
  });

  it('skips today when preparation would end after closing', () => {
    const days = availableDays(schedule, at('2026-12-07', 17, 40), 40, { maxDays: 1 });
    expect(days[0]?.date).toBe('2026-12-08');
  });
});

describe('availableSlots', () => {
  it('lists today from now + prep, in 30 min steps, before closing', () => {
    // The case that failed with the LLM: 16:15, 40 min prep → 17:00 and 17:30 are valid.
    expect(availableSlots('2026-12-07', schedule, at('2026-12-07', 16, 15), 40)).toEqual([
      1020, 1050,
    ]);
  });

  it('lists a full future day widening the step to fit 10 rows', () => {
    const slots = availableSlots('2026-12-08', schedule, at('2026-12-07', 16, 15), 40);
    // 12:00-18:00 at 30 min = 12 slots → widened to 60 min = 6 slots
    expect(slots).toEqual([720, 780, 840, 900, 960, 1020]);
  });

  it('returns nothing for closed days', () => {
    expect(availableSlots('2026-12-09', schedule, at('2026-12-07', 10), 40)).toEqual([]);
    expect(availableSlots('2026-12-13', schedule, at('2026-12-07', 10), 40)).toEqual([]);
  });
});
