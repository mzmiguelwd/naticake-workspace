import type { DeliveryMethod } from '../orders.types';
import { MIN_DELIVERY_ADDRESS_LENGTH } from './order-form.constants';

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
    return isRequired ? 'El teléfono es obligatorio para envíos a domicilio.' : null;
  }

  const digits = extractDigits(trimmed);

  if (trimmed.startsWith(COLOMBIA_DIAL_CODE)) {
    const localDigits = digits.slice(2);
    if (localDigits.length !== COLOMBIA_LOCAL_DIGITS) {
      return 'Ingresa un número celular colombiano de 10 dígitos.';
    }
    return null;
  }

  if (digits.length < MIN_E164_DIGITS || digits.length > MAX_E164_DIGITS) {
    return `Ingresa un número internacional válido (${MIN_E164_DIGITS} a ${MAX_E164_DIGITS} dígitos en total).`;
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
    errors.deliveryAddress = `Debe tener al menos ${MIN_DELIVERY_ADDRESS_LENGTH} caracteres.`;
  }

  const fee = Number(values.deliveryFee);
  if (values.deliveryFee.trim() === '' || !Number.isFinite(fee) || fee < 0) {
    errors.deliveryFee = 'Tarifa inválida.';
  }
}
