import { CUSTOMERS_MESSAGES, DISPLAY_LOCALE, TEST_ORDER_PREFIX } from './customers.constants';
import type { CustomerOrder } from './customers.types';

const dateFormat = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormat = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function format(formatter: Intl.DateTimeFormat, iso: string | null, fallback: string): string {
  if (!iso) return fallback;

  const date = new Date(iso);

  return Number.isNaN(date.getTime()) ? fallback : formatter.format(date);
}

export const formatDate = (iso: string | null, fallback: string = CUSTOMERS_MESSAGES.noDate) =>
  format(dateFormat, iso, fallback);

export const formatDateTime = (iso: string | null) =>
  format(dateTimeFormat, iso, CUSTOMERS_MESSAGES.noDate);

export function formatPhone(phone: string): string {
  return phone.startsWith('+') ? phone : `+${phone}`;
}

/** "T-105" for test orders, "#105" for real ones. */
export function formatOrderNumber({ orderNumber, isTest }: CustomerOrder): string {
  return isTest ? `${TEST_ORDER_PREFIX}${orderNumber}` : `#${orderNumber}`;
}
