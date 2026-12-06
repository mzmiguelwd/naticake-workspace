import { describe, expect, it } from 'vitest';

import {
  addDaysToLocalDate,
  type BusinessSchedule,
  findEarliestSlot,
  getLocalParts,
  isOpenAt,
  localDateTimeToInstant,
  minuteToTime,
  resolveDaySchedule,
  timeToMinute,
  upcomingDays,
  weekdayOfLocalDate,
} from '../business-calendar.js';

// Monday-Saturday 09:00-18:00, Sunday closed.
const weekly = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  isOpen: weekday !== 0,
  opensAtMinute: 540,
  closesAtMinute: 1080,
}));

const schedule: BusinessSchedule = {
  weekly,
  exceptions: [
    // Wednesday 2026-12-09 closed (e.g. personal day)
    {
      date: '2026-12-09',
      isOpen: false,
      opensAtMinute: null,
      closesAtMinute: null,
      note: 'Cerrado',
    },
    // Sunday 2026-12-13 open with extended hours
    { date: '2026-12-13', isOpen: true, opensAtMinute: 600, closesAtMinute: 1320, note: 'Navidad' },
  ],
};

describe('local time helpers (America/Bogota, UTC-5)', () => {
  it('converts a UTC instant into local date, weekday and minute', () => {
    // 2026-12-07T14:30Z = Monday 09:30 in Bogota
    expect(getLocalParts(new Date('2026-12-07T14:30:00Z'))).toEqual({
      date: '2026-12-07',
      weekday: 1,
      minuteOfDay: 570,
    });
  });

  it('handles instants that are still the previous day locally', () => {
    // 2026-12-08T03:00Z = Monday 22:00 in Bogota
    expect(getLocalParts(new Date('2026-12-08T03:00:00Z')).date).toBe('2026-12-07');
  });

  it('converts local date and minute back to UTC', () => {
    expect(localDateTimeToInstant('2026-12-07', 540).toISOString()).toBe(
      '2026-12-07T14:00:00.000Z',
    );
  });

  it('adds days across month and year boundaries', () => {
    expect(addDaysToLocalDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToLocalDate('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('computes weekdays and HH:mm conversions', () => {
    expect(weekdayOfLocalDate('2026-12-06')).toBe(0);
    expect(minuteToTime(545)).toBe('09:05');
    expect(timeToMinute('18:30')).toBe(1110);
  });
});

describe('resolveDaySchedule', () => {
  it('uses the weekly rule when there is no exception', () => {
    expect(resolveDaySchedule('2026-12-07', schedule)).toMatchObject({
      isOpen: true,
      opensAtMinute: 540,
      closesAtMinute: 1080,
      source: 'weekly',
    });
  });

  it('reports a closed weekly day without times', () => {
    expect(resolveDaySchedule('2026-12-06', schedule)).toMatchObject({
      isOpen: false,
      opensAtMinute: null,
      closesAtMinute: null,
    });
  });

  it('lets a closing exception win over an open weekday', () => {
    expect(resolveDaySchedule('2026-12-09', schedule)).toMatchObject({
      isOpen: false,
      source: 'exception',
      note: 'Cerrado',
    });
  });

  it('lets an extended-hours exception open a closed weekday', () => {
    expect(resolveDaySchedule('2026-12-13', schedule)).toMatchObject({
      isOpen: true,
      opensAtMinute: 600,
      closesAtMinute: 1320,
    });
  });
});

describe('isOpenAt', () => {
  it('is open inside the window and closed at the closing minute', () => {
    expect(isOpenAt(localDateTimeToInstant('2026-12-07', 540), schedule)).toBe(true);
    expect(isOpenAt(localDateTimeToInstant('2026-12-07', 1079), schedule)).toBe(true);
    expect(isOpenAt(localDateTimeToInstant('2026-12-07', 1080), schedule)).toBe(false);
  });

  it('is closed on an exception closing day', () => {
    expect(isOpenAt(localDateTimeToInstant('2026-12-09', 700), schedule)).toBe(false);
  });
});

describe('findEarliestSlot', () => {
  it('returns the same instant when already aligned and open', () => {
    const at = localDateTimeToInstant('2026-12-07', 600);
    expect(findEarliestSlot(at, schedule)?.toISOString()).toBe(at.toISOString());
  });

  it('rounds up to the next 15-minute step', () => {
    const at = localDateTimeToInstant('2026-12-07', 601);
    expect(findEarliestSlot(at, schedule)?.toISOString()).toBe(
      localDateTimeToInstant('2026-12-07', 615).toISOString(),
    );
  });

  it('moves to the next opening when requested before opening time', () => {
    const at = localDateTimeToInstant('2026-12-07', 300);
    expect(findEarliestSlot(at, schedule)?.toISOString()).toBe(
      localDateTimeToInstant('2026-12-07', 540).toISOString(),
    );
  });

  it('skips closed days and exceptions', () => {
    // Tuesday 17:55 -> Wednesday is closed by exception -> Thursday 09:00
    const at = localDateTimeToInstant('2026-12-08', 1075);
    expect(findEarliestSlot(at, schedule)?.toISOString()).toBe(
      localDateTimeToInstant('2026-12-10', 540).toISOString(),
    );
  });

  it('returns null when nothing opens within the search range', () => {
    const closed: BusinessSchedule = {
      weekly: weekly.map((rule) => ({ ...rule, isOpen: false })),
      exceptions: [],
    };
    expect(
      findEarliestSlot(new Date('2026-12-07T15:00:00Z'), closed, { searchDays: 3 }),
    ).toBeNull();
  });
});

describe('upcomingDays', () => {
  it('resolves consecutive days including exceptions', () => {
    const days = upcomingDays('2026-12-08', 3, schedule);
    expect(days.map((day) => [day.date, day.isOpen])).toEqual([
      ['2026-12-08', true],
      ['2026-12-09', false],
      ['2026-12-10', true],
    ]);
  });
});
