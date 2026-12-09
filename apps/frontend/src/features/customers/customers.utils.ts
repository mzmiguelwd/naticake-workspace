import {
  CUSTOMER_ORDER_FILTERS,
  CUSTOMER_PHONE_RULES as R,
  type CustomerOrderFilter,
  CUSTOMERS_MESSAGES,
  DISPLAY_LOCALE,
  EDIT_CUSTOMER_MESSAGES,
} from './customers.constants';
import type { UpdateCustomerInput } from './customers.types';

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

/** Status and payment filters of one history filter. */
export function customerOrderFilterQuery(filter: CustomerOrderFilter) {
  const option = CUSTOMER_ORDER_FILTERS.find((item) => item.value === filter);
  return { status: option?.statuses, paymentStatus: option?.paymentStatuses };
}

const onlyDigits = (value: string) => value.replace(/\D/g, '');

/** Splits a stored phone into country code and local number (Colombia and US are recognized). */
export function parseCustomerPhone(rawPhone: string): { dialCode: string; localNumber: string } {
  const digits = onlyDigits(rawPhone);
  for (const [code, local] of [
    [R.defaultDialCode, R.colombiaLocalDigits],
    [R.usDialCode, R.usLocalDigits],
  ] as const) {
    if (digits.startsWith(code) && digits.length === code.length + local) {
      return { dialCode: code, localNumber: digits.slice(code.length) };
    }
  }
  return { dialCode: '', localNumber: digits };
}

export function validateCustomerPhone(dialCode: string, localNumber: string): string | undefined {
  const V = EDIT_CUSTOMER_MESSAGES.validation;
  if (!localNumber) return V.phoneRequired;
  if (dialCode === R.defaultDialCode && localNumber.length !== R.colombiaLocalDigits) {
    return V.colombianPhone;
  }
  const totalDigits = dialCode.length + localNumber.length;
  if (totalDigits < R.minE164Digits || totalDigits > R.maxE164Digits) {
    return V.internationalPhone(R.minE164Digits, R.maxE164Digits);
  }
  return undefined;
}

/** Only what changed; null when nothing did. */
export function buildCustomerUpdate(params: {
  currentName: string | null;
  currentPhone: string;
  name: string;
  dialCode: string;
  localNumber: string;
  reason: string;
}): UpdateCustomerInput | null {
  const name = params.name.trim() || null;
  const phone = `${params.dialCode}${params.localNumber}`;
  const nameChanged = name !== params.currentName;
  const phoneChanged = phone !== onlyDigits(params.currentPhone);
  if (!nameChanged && !phoneChanged) return null;

  const reason = params.reason.trim();
  return {
    ...(nameChanged ? { name } : {}),
    ...(phoneChanged ? { phone } : {}),
    ...(reason ? { reason } : {}),
  };
}
