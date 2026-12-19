import { bogotaDateKey } from '../../utils/date';
import {
  PAGE_PHOTO,
  SETTINGS_LIMITS,
  SETTINGS_MESSAGES as M,
  SOCIAL_HANDLE_PATTERN,
} from './settings.constants';
import type {
  BusinessSettings,
  HeroPhotoSlot,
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

/** A photo slot in the form: the URL saved now, and what the Admin did with it. */
export interface PagePhotoValue {
  savedUrl: string | null;
  /** undefined: unchanged; a data URL: a new photo; null: back to a catalog photo. */
  change?: string | null;
}

export interface PageSettingsValues {
  photos: Record<HeroPhotoSlot, PagePhotoValue>;
  heroTitle: string;
  heroTagline: string;
  storePlace: string;
  storePlaceDetail: string;
  storeCity: string;
  instagramHandle: string;
  tiktokHandle: string;
}

export type PageSettingsField = Exclude<keyof PageSettingsValues, 'photos'>;

const PHOTO_INPUTS = {
  main: 'heroMainImage',
  left: 'heroLeftImage',
  right: 'heroRightImage',
} as const satisfies Record<HeroPhotoSlot, keyof UpdateBusinessSettingsInput>;

const HERO_PHOTO_SLOTS = Object.keys(PHOTO_INPUTS) as HeroPhotoSlot[];

/** The form's starting values, from what is saved. */
export function pageSettingsValues(saved: BusinessSettings): PageSettingsValues {
  return {
    photos: {
      main: { savedUrl: saved.heroMainImageUrl },
      left: { savedUrl: saved.heroLeftImageUrl },
      right: { savedUrl: saved.heroRightImageUrl },
    },
    heroTitle: saved.heroTitle,
    heroTagline: saved.heroTagline,
    storePlace: saved.storePlace,
    storePlaceDetail: saved.storePlaceDetail ?? '',
    storeCity: saved.storeCity,
    instagramHandle: saved.instagramHandle ?? '',
    tiktokHandle: saved.tiktokHandle ?? '',
  };
}

/** The photo the slot shows now: the new one, none, or the saved one. */
export const photoPreview = (photo: PagePhotoValue): string | null =>
  photo.change === undefined ? photo.savedUrl : photo.change;

/** Why a picked file cannot be used, or null when it can. */
export function pagePhotoError(file: Pick<File, 'type' | 'size'>): string | null {
  if (!(PAGE_PHOTO.types as readonly string[]).includes(file.type)) return M.page.photoInvalidType;
  if (file.size > PAGE_PHOTO.maxBytes) return M.page.photoTooLarge;
  return null;
}

const L = SETTINGS_LIMITS;

const outOfRange = (text: string, min: number, max: number) =>
  text.length < min || text.length > max;

/** A username without spaces or the leading "@"; blank is valid (it hides the account). */
const cleanHandle = (text: string) => text.trim().replace(/^@/, '');

/**
 * What changed in the public page form, split in requests: texts and removed photos first,
 * then one request per new photo, so no request carries more than one photo. `errors` names
 * the fields out of range, which are not sent.
 */
export function pageSettingsChanges(saved: BusinessSettings, values: PageSettingsValues) {
  const text = {
    heroTitle: values.heroTitle.trim(),
    heroTagline: values.heroTagline.trim(),
    storePlace: values.storePlace.trim(),
    storePlaceDetail: values.storePlaceDetail.trim(),
    storeCity: values.storeCity.trim(),
    instagramHandle: cleanHandle(values.instagramHandle),
    tiktokHandle: cleanHandle(values.tiktokHandle),
  };

  const errors: Partial<Record<PageSettingsField, string>> = {};
  if (outOfRange(text.heroTitle, L.heroTitleMin, L.heroTitleMax)) {
    errors.heroTitle = M.page.heroTitleRange;
  }
  if (outOfRange(text.heroTagline, L.heroTaglineMin, L.heroTaglineMax)) {
    errors.heroTagline = M.page.heroTaglineRange;
  }
  if (outOfRange(text.storePlace, L.storePlaceMin, L.storePlaceMax)) {
    errors.storePlace = M.page.storePlaceRange;
  }
  if (text.storePlaceDetail.length > L.storePlaceDetailMax) {
    errors.storePlaceDetail = M.page.storePlaceDetailMax;
  }
  if (outOfRange(text.storeCity, L.storeCityMin, L.storeCityMax)) {
    errors.storeCity = M.page.storeCityRange;
  }
  for (const field of ['instagramHandle', 'tiktokHandle'] as const) {
    if (text[field] && !SOCIAL_HANDLE_PATTERN.test(text[field])) {
      errors[field] = M.page.socialInvalid;
    }
  }

  const first: UpdateBusinessSettingsInput = {};
  const required = ['heroTitle', 'heroTagline', 'storePlace', 'storeCity'] as const;
  for (const field of required) {
    if (!errors[field] && text[field] !== saved[field]) first[field] = text[field];
  }
  const optional = ['storePlaceDetail', 'instagramHandle', 'tiktokHandle'] as const;
  for (const field of optional) {
    if (!errors[field] && (text[field] || null) !== saved[field])
      first[field] = text[field] || null;
  }

  const uploads: UpdateBusinessSettingsInput[] = [];
  for (const slot of HERO_PHOTO_SLOTS) {
    const { change } = values.photos[slot];
    if (change === null) first[PHOTO_INPUTS[slot]] = null;
    else if (change !== undefined) uploads.push({ [PHOTO_INPUTS[slot]]: change });
  }

  const requests = Object.keys(first).length > 0 ? [first, ...uploads] : uploads;
  return { requests, errors, isDirty: requests.length > 0 };
}
