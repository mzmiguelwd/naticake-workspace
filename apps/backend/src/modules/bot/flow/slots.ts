import {
  addDaysToLocalDate,
  type BusinessSchedule,
  getLocalParts,
  localDateTimeToInstant,
  resolveDaySchedule,
} from '../../../shared/time/business-calendar.js';

export interface DayOption {
  date: string;
  /** Earliest valid slot of that day (minutes since midnight, Bogota). */
  firstSlotMinute: number;
}

/** Fits the slots of a day into a WhatsApp list (max 10 rows). */
const MAX_SLOTS = 10;
const SLOT_STEPS = [30, 60, 90, 120] as const;

/**
 * Earliest valid minute of a local date: the opening time, or `now + prep` rounded up to the
 * step when the date is today. Null when nothing fits before closing.
 */
function earliestMinute(
  date: string,
  schedule: BusinessSchedule,
  now: Date,
  prepMinutes: number,
  step: number,
): { opens: number; closes: number; first: number } | null {
  const day = resolveDaySchedule(date, schedule);
  if (!day.isOpen || day.opensAtMinute === null || day.closesAtMinute === null) return null;

  const ready = new Date(now.getTime() + prepMinutes * 60_000);
  const readyLocal = getLocalParts(ready);
  let first = day.opensAtMinute;

  if (readyLocal.date > date) return null;
  if (readyLocal.date === date) {
    const minute = readyLocal.minuteOfDay + (ready.getSeconds() > 0 ? 1 : 0);
    first = Math.max(first, Math.ceil(minute / step) * step);
  }

  return first < day.closesAtMinute
    ? { opens: day.opensAtMinute, closes: day.closesAtMinute, first }
    : null;
}

/** Next open days (up to `maxDays` options, searching `searchDays` ahead) with at least one slot. */
export function availableDays(
  schedule: BusinessSchedule,
  now: Date,
  prepMinutes: number,
  { maxDays = 7, searchDays = 21 }: { maxDays?: number; searchDays?: number } = {},
): DayOption[] {
  const today = getLocalParts(now).date;
  const days: DayOption[] = [];

  for (let offset = 0; offset < searchDays && days.length < maxDays; offset += 1) {
    const date = addDaysToLocalDate(today, offset);
    const window = earliestMinute(date, schedule, now, prepMinutes, SLOT_STEPS[0]);
    if (window) days.push({ date, firstSlotMinute: window.first });
  }

  return days;
}

/**
 * Valid delivery/pickup times of a day, as minutes since midnight. The step grows (30, 60,
 * 90, 120 min) until the slots fit in one WhatsApp list; the last slot is before closing.
 */
export function availableSlots(
  date: string,
  schedule: BusinessSchedule,
  now: Date,
  prepMinutes: number,
): number[] {
  for (const step of SLOT_STEPS) {
    const window = earliestMinute(date, schedule, now, prepMinutes, step);
    if (!window) return [];

    const slots: number[] = [];
    for (let minute = window.first; minute < window.closes; minute += step) slots.push(minute);
    if (slots.length <= MAX_SLOTS || step === SLOT_STEPS.at(-1)) return slots.slice(0, MAX_SLOTS);
  }
  return [];
}

/** Instant of a slot (used to double-check before saving). */
export const slotInstant = (date: string, minute: number) => localDateTimeToInstant(date, minute);
