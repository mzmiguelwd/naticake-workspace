import { formatLocalDateTimeInput } from '../../../utils/date';
import type {
  DeliveryMethod,
  OrderDetail,
  OrderDiscountEntry,
  PaymentMethod,
  UpdateOrderInput,
} from '../orders.types';
import { DISCOUNT_REASON_MAX_LENGTH } from './order-form.constants';
import {
  hasPhoneValue,
  type OrderFormErrors,
  validateDeliveryFields,
  validatePhone,
} from './order-form.validation';

/** Sections of the edit form, in the same order as the Caja checkout. */
export type EditOrderSection = 'discount' | 'customer' | 'delivery' | 'schedule' | 'event';

export interface EditOrderValues {
  customerPhone: string;
  customerName: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  deliveryNotes: string;
  deliveryFee: string;
  discounts: OrderDiscountEntry[];
  scheduledFor: string;
  eventId: string;
  reason: string;
}

export interface EditOrderTotals {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  nextTotal: number;
  confirmedPaid: number;
  isBelowPaid: boolean;
  refundAmount: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** The order as the form starts: its discount becomes one editable line, as it was saved. */
export function initialEditValues(order: OrderDetail): EditOrderValues {
  const discount = order.discount ?? 0;
  return {
    customerPhone: order.customerPhone ?? '',
    customerName: order.customerName ?? '',
    deliveryMethod: order.deliveryMethod,
    deliveryAddress: order.deliveryAddress ?? '',
    deliveryNotes: order.deliveryNotes ?? '',
    deliveryFee: order.deliveryMethod === 'DELIVERY' ? String(order.deliveryFee ?? 0) : '',
    discounts:
      discount > 0
        ? [{ reason: order.discountReason?.trim() || 'Descuento', amount: discount }]
        : [],
    scheduledFor: formatLocalDateTimeInput(new Date(order.scheduledFor)),
    eventId: order.eventId ?? '',
    reason: '',
  };
}

export function computeEditTotals(
  order: OrderDetail,
  values: EditOrderValues,
  subtotal: number,
): EditOrderTotals {
  const feeInput = values.deliveryMethod === 'DELIVERY' ? Number(values.deliveryFee || 0) : 0;
  const deliveryFee = Number.isFinite(feeInput) && feeInput > 0 ? feeInput : 0;
  const discount = round2(values.discounts.reduce((sum, item) => sum + item.amount, 0));
  const nextTotal = Math.max(0, round2(subtotal - discount + deliveryFee));
  const confirmedPaid =
    order.payments
      ?.filter((payment) => payment.status === 'CONFIRMED')
      .reduce((sum, payment) => sum + payment.amount, 0) ?? 0;
  const isBelowPaid = order.total !== undefined && nextTotal < confirmedPaid;

  return {
    subtotal,
    discount,
    deliveryFee,
    nextTotal,
    confirmedPaid,
    isBelowPaid,
    refundAmount: isBelowPaid ? round2(confirmedPaid - nextTotal) : 0,
  };
}

/** Saved as one reason, the way the API stores it ("Cliente frecuente · Cortesía"). */
export const joinDiscountReasons = (discounts: OrderDiscountEntry[]) =>
  discounts
    .map((item) => item.reason.trim())
    .filter(Boolean)
    .join(' · ');

export function validateEditOrder(
  values: EditOrderValues,
  totals: EditOrderTotals,
  hasFinancials: boolean,
): OrderFormErrors {
  const errors: OrderFormErrors = {};

  const phoneError = validatePhone(values.customerPhone, values.deliveryMethod === 'DELIVERY');
  if (phoneError) errors.customerPhone = phoneError;

  validateDeliveryFields(values, errors);

  if (hasFinancials) {
    if (totals.discount > totals.subtotal) {
      errors.discount = 'El descuento no puede superar el subtotal.';
    } else if (totals.nextTotal <= 0) {
      errors.discount = 'El total del pedido debe ser mayor a cero.';
    } else if (joinDiscountReasons(values.discounts).length > DISCOUNT_REASON_MAX_LENGTH) {
      errors.discountReason = `Los motivos juntos no pueden superar ${DISCOUNT_REASON_MAX_LENGTH} caracteres.`;
    }
  }

  if (!values.scheduledFor || Number.isNaN(new Date(values.scheduledFor).getTime())) {
    errors.scheduledFor = 'Selecciona la fecha y hora.';
  }

  return errors;
}

/** The section to open so the first problem is visible. */
export function sectionWithFirstError(errors: OrderFormErrors): EditOrderSection | null {
  if (errors.discount || errors.discountReason) return 'discount';
  if (errors.customerPhone || errors.customerName) return 'customer';
  if (errors.deliveryAddress || errors.deliveryNotes || errors.deliveryFee) return 'delivery';
  if (errors.scheduledFor) return 'schedule';
  if (errors.eventId) return 'event';
  return null;
}

export function buildUpdateOrderInput(params: {
  values: EditOrderValues;
  totals: EditOrderTotals;
  items: { productId: string; quantity: number }[];
  hasFinancials: boolean;
  eventChanged: boolean;
  refundMethod: PaymentMethod;
}): UpdateOrderInput {
  const { values, totals, hasFinancials } = params;
  const isDelivery = values.deliveryMethod === 'DELIVERY';
  const phone = values.customerPhone.trim();

  return {
    customerPhone: hasPhoneValue(phone) ? phone : null,
    customerName: values.customerName.trim() || null,
    deliveryMethod: values.deliveryMethod,
    deliveryAddress: isDelivery ? values.deliveryAddress.trim() : null,
    deliveryNotes: isDelivery ? values.deliveryNotes.trim() || null : null,
    deliveryFee: totals.deliveryFee,
    ...(hasFinancials
      ? {
          discount: totals.discount,
          discountReason: totals.discount > 0 ? joinDiscountReasons(values.discounts) : null,
        }
      : {}),
    ...(totals.isBelowPaid ? { refundConfirmed: true, refundMethod: params.refundMethod } : {}),
    // Only when it changed: an event that is no longer active is kept as it was.
    ...(params.eventChanged ? { eventId: values.eventId || null } : {}),
    scheduledFor: new Date(values.scheduledFor).toISOString(),
    items: params.items,
    reason: values.reason.trim() || null,
  };
}
