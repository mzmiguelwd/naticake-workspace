/**
 * Pure business-calendar logic: resolves the opening window of a local date from the weekly
 * schedule plus date-specific exceptions, and finds valid order slots.
 *
 * All "local" values are in the business time zone (America/Bogota). Instants are UTC Dates.
 * No I/O here: callers load the schedule and pass it in, so this file is fully unit-testable.
 */

import { MINUTE_MS } from './time.constants.js';

export const BUSINESS_TIME_ZONE = 'America/Bogota';

export const MINUTES_PER_DAY = 24 * 60;
const DEFAULT_SLOT_STEP_MINUTES = 15;
const DEFAULT_SEARCH_DAYS = 30;
const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface WeeklyHoursRule {
  /** 0 = Sunday ... 6 = Saturday. */
  weekday: number;
  isOpen: boolean;
  opensAtMinute: number;
  closesAtMinute: number;
}

export interface HoursExceptionRule {
  /** Local date, `YYYY-MM-DD`. */
  date: string;
  isOpen: boolean;
  opensAtMinute: number | null;
  closesAtMinute: number | null;
  note: string | null;
}

export interface BusinessSchedule {
  weekly: readonly WeeklyHoursRule[];
  exceptions: readonly HoursExceptionRule[];
}

export interface DaySchedule {
  date: string;
  weekday: number;
  isOpen: boolean;
  opensAtMinute: number | null;
  closesAtMinute: number | null;
  source: 'weekly' | 'exception';
  note: string | null;
}

export interface LocalParts {
  date: string;
  weekday: number;
  minuteOfDay: number;
}

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const localFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  weekday: 'short',
  hourCycle: 'h23',
});

function formatParts(instant: Date) {
  const parts = Object.fromEntries(
    localFormatter.formatToParts(instant).map((part) => [part.type, part.value]),
  );

  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    weekday: WEEKDAY_INDEX[parts.weekday ?? ''] ?? 0,
  };
}

const pad = (value: number) => String(value).padStart(2, '0');

/** Local calendar date, weekday and minute of day of an instant in the business time zone. */
export function getLocalParts(instant: Date): LocalParts {
  const p = formatParts(instant);

  return {
    date: `${p.year}-${pad(p.month)}-${pad(p.day)}`,
    weekday: p.weekday,
    minuteOfDay: p.hour * 60 + p.minute,
  };
}

function parseLocalDate(date: string): { year: number; month: number; day: number } {
  const match = LOCAL_DATE_PATTERN.exec(date);
  if (!match) throw new RangeError(`Invalid local date: ${date}`);

  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** Offset (ms) between local wall time and UTC at an instant. */
function timeZoneOffsetMs(instant: Date): number {
  const p = formatParts(instant);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const wholeSeconds = Math.floor(instant.getTime() / 1000) * 1000;

  return asUtc - wholeSeconds;
}

/** Converts a local date + minute of day (business time zone) into a UTC instant. */
export function localDateTimeToInstant(date: string, minuteOfDay: number): Date {
  const { year, month, day } = parseLocalDate(date);
  const guess = Date.UTC(year, month - 1, day, 0, minuteOfDay);
  const offset = timeZoneOffsetMs(new Date(guess));

  return new Date(guess - offset);
}

/** Adds whole days to a local date (`YYYY-MM-DD`). */
export function addDaysToLocalDate(date: string, days: number): string {
  const { year, month, day } = parseLocalDate(date);
  const next = new Date(Date.UTC(year, month - 1, day + days));

  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
}

/** Weekday (0 = Sunday) of a local date. */
export function weekdayOfLocalDate(date: string): number {
  const { year, month, day } = parseLocalDate(date);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/** `540` → `"09:00"`. */
export function minuteToTime(minuteOfDay: number): string {
  return `${pad(Math.floor(minuteOfDay / 60))}:${pad(minuteOfDay % 60)}`;
}

/** `"09:00"` → `540`. Assumes a valid `HH:mm` string (validated by Zod at the edge). */
export function timeToMinute(time: string): number {
  const [hours = '0', minutes = '0'] = time.split(':');
  return Number(hours) * 60 + Number(minutes);
}

/** Opening window of a local date: the exception wins over the weekly rule. */
export function resolveDaySchedule(date: string, schedule: BusinessSchedule): DaySchedule {
  const weekday = weekdayOfLocalDate(date);
  const exception = schedule.exceptions.find((rule) => rule.date === date);

  if (exception) {
    return {
      date,
      weekday,
      isOpen: exception.isOpen,
      opensAtMinute: exception.isOpen ? exception.opensAtMinute : null,
      closesAtMinute: exception.isOpen ? exception.closesAtMinute : null,
      source: 'exception',
      note: exception.note,
    };
  }

  const weekly = schedule.weekly.find((rule) => rule.weekday === weekday);
  const isOpen = weekly?.isOpen ?? false;

  return {
    date,
    weekday,
    isOpen,
    opensAtMinute: isOpen && weekly ? weekly.opensAtMinute : null,
    closesAtMinute: isOpen && weekly ? weekly.closesAtMinute : null,
    source: 'weekly',
    note: null,
  };
}

/** True when the business is open at the instant (window is [opensAt, closesAt)). */
export function isOpenAt(instant: Date, schedule: BusinessSchedule): boolean {
  const local = getLocalParts(instant);
  const day = resolveDaySchedule(local.date, schedule);

  return (
    day.isOpen &&
    day.opensAtMinute !== null &&
    day.closesAtMinute !== null &&
    local.minuteOfDay >= day.opensAtMinute &&
    local.minuteOfDay < day.closesAtMinute
  );
}

export interface FindSlotOptions {
  /** Slots are aligned to this step in local minutes (default 15). */
  stepMinutes?: number;
  /** How many local days ahead to search (default 30). */
  searchDays?: number;
}

/**
 * Earliest instant >= `notBefore`, aligned to `stepMinutes`, that falls inside an opening
 * window. Returns null when nothing opens within `searchDays`.
 */
export function findEarliestSlot(
  notBefore: Date,
  schedule: BusinessSchedule,
  {
    stepMinutes = DEFAULT_SLOT_STEP_MINUTES,
    searchDays = DEFAULT_SEARCH_DAYS,
  }: FindSlotOptions = {},
): Date | null {
  const start = getLocalParts(notBefore);
  const startMinute = start.minuteOfDay + (notBefore.getTime() % MINUTE_MS === 0 ? 0 : 1);

  for (let offset = 0; offset <= searchDays; offset += 1) {
    const date = addDaysToLocalDate(start.date, offset);
    const day = resolveDaySchedule(date, schedule);
    if (!day.isOpen || day.opensAtMinute === null || day.closesAtMinute === null) continue;

    const earliest = offset === 0 ? Math.max(day.opensAtMinute, startMinute) : day.opensAtMinute;
    const aligned = Math.ceil(earliest / stepMinutes) * stepMinutes;

    if (aligned < day.closesAtMinute) return localDateTimeToInstant(date, aligned);
  }

  return null;
}

/** Resolved schedule for `days` consecutive local dates starting at `fromDate`. */
export function upcomingDays(
  fromDate: string,
  days: number,
  schedule: BusinessSchedule,
): DaySchedule[] {
  return Array.from({ length: days }, (_, offset) =>
    resolveDaySchedule(addDaysToLocalDate(fromDate, offset), schedule),
  );
}
