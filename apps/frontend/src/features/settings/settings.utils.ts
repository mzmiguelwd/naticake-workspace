/** Spanish weekday names indexed like Date.getDay() (0 = Sunday). */
export const WEEKDAY_NAMES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
] as const;

/** Display order of the week: Monday first, Sunday last. */
export const WEEK_DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

const BUSINESS_TIME_ZONE = 'America/Bogota';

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

const TODAY_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Local dates are parsed at UTC midnight and formatted in UTC so the day never shifts. */
const toUtcDate = (date: string) => new Date(`${date}T00:00:00.000Z`);

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** `2026-12-24` → `Jueves 24 de diciembre`. */
export function formatLongDate(date: string): string {
  return capitalize(LONG_DATE_FORMATTER.format(toUtcDate(date)));
}

/** `2026-12-24` → `jue, 24 dic`. */
export function formatShortDate(date: string): string {
  return SHORT_DATE_FORMATTER.format(toUtcDate(date));
}

/** Today's date in the business time zone (`YYYY-MM-DD`). */
export function todayInBusinessZone(now: Date = new Date()): string {
  return TODAY_FORMATTER.format(now);
}

/** `12:00` → `12:00 m.`, `18:30` → `6:30 p. m.` (Colombian 12-hour style). */
export function formatTime12h(time: string): string {
  const [hoursText = '0', minutes = '00'] = time.split(':');
  const hours = Number(hoursText);

  if (hours === 12 && minutes === '00') return '12:00 m.';

  const suffix = hours < 12 ? 'a. m.' : 'p. m.';
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;

  return `${displayHours}:${minutes} ${suffix}`;
}

/** Human-readable opening window: `12:00 m. – 6:00 p. m.` or `Cerrado`. */
export function formatWindow(isOpen: boolean, opensAt: string | null, closesAt: string | null) {
  if (!isOpen || !opensAt || !closesAt) return 'Cerrado';
  return `${formatTime12h(opensAt)} – ${formatTime12h(closesAt)}`;
}

/** `HH:mm` comparison helper (zero-padded strings compare lexicographically). */
export const isValidRange = (opensAt: string, closesAt: string) => opensAt < closesAt;
