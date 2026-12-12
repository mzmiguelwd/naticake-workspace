/** The business runs on Bogota time, whatever the device's time zone is. */
export const BOGOTA_TIME_ZONE = 'America/Bogota';

const BOGOTA_DATE_KEY = new Intl.DateTimeFormat('en-CA', {
  timeZone: BOGOTA_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const BOGOTA_TIME = new Intl.DateTimeFormat('es-CO', {
  timeZone: BOGOTA_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
});

/** The Bogota calendar day of an instant, as `YYYY-MM-DD` (to compare days or send to the API). */
export function bogotaDateKey(date: Date): string {
  return BOGOTA_DATE_KEY.format(date);
}

/** `3:41 p. m.` in Bogota time. */
export function formatBogotaTime(date: Date | string): string {
  return BOGOTA_TIME.format(typeof date === 'string' ? new Date(date) : date);
}

const BOGOTA_SHORT_DAY = new Intl.DateTimeFormat('es-CO', {
  timeZone: BOGOTA_TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

/** `lun 15 dic · 3:00 p. m.` in Bogota time, for compact rows. */
export function formatBogotaShortDateTime(date: Date | string): string {
  const instant = typeof date === 'string' ? new Date(date) : date;
  return `${BOGOTA_SHORT_DAY.format(instant).replace(',', '')} · ${BOGOTA_TIME.format(instant)}`;
}

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDateTime(isoDate: string): string {
  return DATE_TIME_FORMATTER.format(new Date(isoDate));
}

/** A Date as the value of an `<input type="datetime-local">` (local time, minutes). */
export function formatLocalDateTimeInput(date: Date): string {
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}
