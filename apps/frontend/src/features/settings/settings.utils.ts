import { bogotaDateKey } from '../../utils/date';
import { SETTINGS_LIMITS, SETTINGS_MESSAGES as M } from './settings.constants';
import type {
  BusinessSettings,
  UpdateBusinessSettingsInput,
  UpsertExceptionInput,
} from './settings.types';

const LONG_DATE_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** Local dates are parsed at UTC midnight and formatted in UTC so the day never shifts. */
const toUtcDate = (date: string) => new Date(`${date}T00:00:00.000Z`);

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** `2026-12-24` → `Jueves 24 de diciembre`. */
export function formatLongDate(date: string): string {
  return capitalize(LONG_DATE_FORMATTER.format(toUtcDate(date)));
}

/** `2026-12-24` → `Jue, 24 de dic.` (only the first letter is capitalized). */
export function formatShortDate(date: string): string {
  return capitalize(SHORT_DATE_FORMATTER.format(toUtcDate(date)));
}

/** Today's date in the business time zone (`YYYY-MM-DD`). */
export function todayInBusinessZone(now: Date = new Date()): string {
  return bogotaDateKey(now);
}

/** `12:00` → `12:00 m.`, `18:30` → `6:30 p. m.` (Colombian 12-hour style). */
export function formatTime12h(time: string): string {
  const [hoursText = '0', minutes = '00'] = time.split(':');
  const hours = Number(hoursText);

  if (hours === 12 && minutes === '00') return M.noon;

  const suffix = hours < 12 ? M.am : M.pm;
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;

  return `${displayHours}:${minutes} ${suffix}`;
}

/** Human-readable opening window: `12:00 m. – 6:00 p. m.` or `Cerrado`. */
export function formatWindow(isOpen: boolean, opensAt: string | null, closesAt: string | null) {
  if (!isOpen || !opensAt || !closesAt) return M.closed;
  return `${formatTime12h(opensAt)} – ${formatTime12h(closesAt)}`;
}

/** `HH:mm` comparison helper (zero-padded strings compare lexicographically). */
export const isValidRange = (opensAt: string, closesAt: string) => opensAt < closesAt;

export interface BotSettingsValues {
  botEnabled: boolean;
  ttl: string;
  policy: string;
  instructions: string;
}

/** What changed in the bot settings, and which fields are out of range (those are not sent). */
export function botSettingsChanges(saved: BusinessSettings, values: BotSettingsValues) {
  const ttl = Number(values.ttl);
  const ttlInvalid =
    !Number.isInteger(ttl) ||
    ttl < SETTINGS_LIMITS.paymentWindowMin ||
    ttl > SETTINGS_LIMITS.paymentWindowMax;
  const policy = values.policy.trim();
  const policyInvalid =
    policy.length < SETTINGS_LIMITS.deliveryPolicyMin ||
    policy.length > SETTINGS_LIMITS.deliveryPolicyMax;

  // Blank clears the instructions (the team sends how to pay); otherwise they need some detail.
  const instructions = values.instructions.trim();
  const instructionsInvalid =
    instructions.length > 0 &&
    (instructions.length < SETTINGS_LIMITS.transferInstructionsMin ||
      instructions.length > SETTINGS_LIMITS.transferInstructionsMax);

  const changes: UpdateBusinessSettingsInput = {};
  if (values.botEnabled !== saved.botEnabled) changes.botEnabled = values.botEnabled;
  if (!ttlInvalid && ttl !== saved.paymentWindowMinutes) changes.paymentWindowMinutes = ttl;
  if (!policyInvalid && policy !== saved.deliveryPolicyText) changes.deliveryPolicyText = policy;

  if (!instructionsInvalid && (instructions || null) !== saved.transferInstructions) {
    changes.transferInstructions = instructions || null;
  }

  return {
    changes,
    ttlInvalid,
    policyInvalid,
    instructionsInvalid,
    isDirty: Object.keys(changes).length > 0,
  };
}

export interface ExceptionFormValues {
  date: string;
  isOpen: boolean;
  opensAt: string;
  closesAt: string;
  note: string;
}

/** A closed day sends no hours; a blank note is sent as null. */
export function buildExceptionInput(form: ExceptionFormValues): UpsertExceptionInput {
  return {
    isOpen: form.isOpen,
    opensAt: form.isOpen ? form.opensAt : null,
    closesAt: form.isOpen ? form.closesAt : null,
    note: form.note.trim() || null,
  };
}

/**
 * The fortune notes as the Admin types them: one per line. Blank lines are skipped; `valid`
 * mirrors the backend rule (1 to 12 notes of 3 to 80 characters).
 */
export function parseFortuneNotes(text: string): { notes: string[]; valid: boolean } {
  const notes = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const valid =
    notes.length >= 1 &&
    notes.length <= SETTINGS_LIMITS.fortuneNotesMax &&
    notes.every(
      (note) =>
        note.length >= SETTINGS_LIMITS.fortuneNoteMin &&
        note.length <= SETTINGS_LIMITS.fortuneNoteMax,
    );
  return { notes, valid };
}
