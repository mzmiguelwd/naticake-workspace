import { formatLocalDateTimeInput } from '../../utils/date';
import {
  DEFAULT_EVENT_DURATION_MS,
  EVENT_IMAGE,
  EVENT_LIMITS,
  EVENTS_MESSAGES,
  type EventStatusFilter,
} from './events.constants';
import type { CreateEventInput, EventItem, EventStatus } from './events.types';

const DISPLAY_LOCALE = 'es-CO';

const DATE_FORMATTER = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
  month: 'long',
  year: 'numeric',
});

export function formatEventDate(isoDate: string): string {
  return DATE_FORMATTER.format(new Date(isoDate));
}

/** "2026-12" for the month filter. */
export function getMonthKey(isoDate: string): string {
  const date = new Date(isoDate);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** "Diciembre de 2026". */
export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  const formatted = MONTH_YEAR_FORMATTER.format(new Date(year, month - 1, 1));
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Months that have events, newest first. */
export function buildMonthOptions(events: Pick<EventItem, 'startsAt'>[]) {
  const keys = new Set(events.map((item) => getMonthKey(item.startsAt)));
  return [...keys]
    .sort((a, b) => b.localeCompare(a))
    .map((key) => ({ value: key, label: formatMonthLabel(key) }));
}

export interface EventListFilters {
  status: EventStatusFilter;
  month: string;
  query: string;
}

/** Status, month of the start date, and a search over name, location and notes. */
export function filterEvents<T extends EventItem>(events: T[], filters: EventListFilters): T[] {
  const query = filters.query.trim().toLowerCase();
  return events.filter((item) => {
    if (filters.status !== 'ALL' && item.status !== filters.status) return false;
    if (filters.month && getMonthKey(item.startsAt) !== filters.month) return false;
    if (!query) return true;
    return [item.name, item.location ?? '', item.notes ?? '']
      .join(' ')
      .toLowerCase()
      .includes(query);
  });
}

/** A new event starts at the current hour and lasts the default duration. */
export function defaultEventRange(now = new Date()): { startsAt: string; endsAt: string } {
  const start = new Date(now);
  start.setMinutes(0, 0, 0);
  return {
    startsAt: formatLocalDateTimeInput(start),
    endsAt: formatLocalDateTimeInput(new Date(start.getTime() + DEFAULT_EVENT_DURATION_MS)),
  };
}

/** Moving the start past the end pushes the end out by the default duration. */
export function endAfterStart(nextStart: string, endsAt: string): string {
  if (!nextStart) return endsAt;
  const start = new Date(nextStart);
  if (endsAt && new Date(endsAt) > start) return endsAt;
  return formatLocalDateTimeInput(new Date(start.getTime() + DEFAULT_EVENT_DURATION_MS));
}

export interface EventFormValues {
  name: string;
  location: string;
  notes: string;
  startsAt: string;
  endsAt: string;
  status: EventStatus;
}

export function validateEventFields(values: EventFormValues): string | null {
  const V = EVENTS_MESSAGES.form.validation;
  if (values.name.trim().length < EVENT_LIMITS.nameMin) return V.nameMin;
  if (values.location.trim().length < EVENT_LIMITS.locationMin) return V.locationMin;
  if (!values.startsAt || !values.endsAt || new Date(values.endsAt) <= new Date(values.startsAt)) {
    return V.endBeforeStart;
  }
  return null;
}

/** The API body; the image is sent only when it changed (null removes it). */
export function buildEventPayload(
  values: EventFormValues,
  imageDraft: string | null | undefined,
): CreateEventInput {
  return {
    name: values.name.trim(),
    location: values.location.trim() || null,
    notes: values.notes.trim() || null,
    startsAt: new Date(values.startsAt).toISOString(),
    endsAt: new Date(values.endsAt).toISOString(),
    status: values.status,
    ...(imageDraft !== undefined ? { image: imageDraft } : {}),
  };
}

/** Why a picked file cannot be the event photo, or null when it can. */
export function imageFileError(file: Pick<File, 'type' | 'size'>): string | null {
  const M = EVENTS_MESSAGES.form.image;
  if (!(EVENT_IMAGE.types as readonly string[]).includes(file.type)) return M.invalidType;
  if (file.size > EVENT_IMAGE.maxBytes) return M.tooLarge;
  return null;
}
