import type { DeliveryMethod } from '../orders.types';
import { MIN_DELIVERY_ADDRESS_LENGTH, ORDER_FORM_MESSAGES } from './order-form.constants';

const COLOMBIA_DIAL_CODE = '+57';
const COLOMBIA_LOCAL_DIGITS = 10;
const MIN_E164_DIGITS = 8;
const MAX_E164_DIGITS = 15;

/** Field errors keyed by API field name (customerPhone, deliveryAddress...). */
export type OrderFormErrors = Record<string, string>;

function extractDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** False for an empty input or one holding only the default "+57". */
export function hasPhoneValue(phone: string): boolean {
  const digits = extractDigits(phone);
  return digits.length > 0 && phone.trim() !== COLOMBIA_DIAL_CODE;
}

export function validatePhone(phone: string, isRequired: boolean): string | null {
  const trimmed = phone.trim();

  if (!hasPhoneValue(trimmed)) {
    return isRequired ? ORDER_FORM_MESSAGES.validation.phoneRequired : null;
  }

  const digits = extractDigits(trimmed);

  if (trimmed.startsWith(COLOMBIA_DIAL_CODE)) {
    const localDigits = digits.slice(2);
    if (localDigits.length !== COLOMBIA_LOCAL_DIGITS) {
      return ORDER_FORM_MESSAGES.validation.colombianPhone;
    }
    return null;
  }

  if (digits.length < MIN_E164_DIGITS || digits.length > MAX_E164_DIGITS) {
    return ORDER_FORM_MESSAGES.validation.internationalPhone(MIN_E164_DIGITS, MAX_E164_DIGITS);
  }

  return null;
}

/** Address and fee rules for a delivery order; pickup orders have nothing to check. */
export function validateDeliveryFields(
  values: { deliveryMethod: DeliveryMethod; deliveryAddress: string; deliveryFee: string },
  errors: OrderFormErrors,
): void {
  if (values.deliveryMethod !== 'DELIVERY') return;

  if (values.deliveryAddress.trim().length < MIN_DELIVERY_ADDRESS_LENGTH) {
    errors.deliveryAddress = ORDER_FORM_MESSAGES.validation.addressTooShort;
  }

  // 0 is valid: someone from the team may take it without charging the customer.
  const fee = Number(values.deliveryFee);
  if (values.deliveryFee.trim() === '') {
    errors.deliveryFee = ORDER_FORM_MESSAGES.validation.feeRequired;
  } else if (!Number.isFinite(fee) || fee < 0) {
    errors.deliveryFee = ORDER_FORM_MESSAGES.validation.invalidFee;
  }
}
