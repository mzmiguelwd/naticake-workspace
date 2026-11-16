import {
  CUSTOMERS_MESSAGES,
  DISPLAY_CURRENCY,
  DISPLAY_LOCALE,
  TEST_ORDER_PREFIX,
} from './customers.constants';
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

const currencyFormat = new Intl.NumberFormat(DISPLAY_LOCALE, {
  style: 'currency',
  currency: DISPLAY_CURRENCY,
  maximumFractionDigits: 0,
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

export const formatCurrency = (amount: number): string => currencyFormat.format(amount);

/** "T-105" for test orders, "#105" for real ones. */
export function formatOrderNumber({ orderNumber, isTest }: CustomerOrder): string {
  return isTest ? `${TEST_ORDER_PREFIX}${orderNumber}` : `#${orderNumber}`;
}
