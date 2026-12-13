import { BUSINESS_TIME_ZONE } from './business-calendar.js';

const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', {
  timeZone: BUSINESS_TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

/** Instant → `martes, 8 de diciembre, 3:00 p. m.` in Bogota time (plain spaces, for WhatsApp). */
export function formatLocalDateTime(instant: Date): string {
  return dateTimeFormatter.format(instant).replace(/\u00a0|\u202f/g, ' ');
}
