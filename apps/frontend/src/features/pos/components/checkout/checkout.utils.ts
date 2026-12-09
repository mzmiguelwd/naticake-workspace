import type { CreateOrderInput } from '../../../orders/orders.types';
import { ORDER_FORM_MESSAGES } from '../../../orders/order-form/order-form.constants';
import {
  hasPhoneValue,
  type OrderFormErrors,
  validateDeliveryFields,
  validatePhone,
} from '../../../orders/order-form/order-form.validation';
import type { CheckoutItem, CheckoutTotals, CheckoutValues, SelectedCombo } from './checkout.types';

const MINUTE_MS = 60_000;

/** Same windows as the API (order-creation.service.ts). */
export const MAX_SCHEDULE_DAYS = 30;
export const MAX_BACKDATE_DAYS = 365;
/** A scheduled time a little in the past (the form was open a while) is still accepted. */
const SCHEDULE_GRACE_MS = 2 * MINUTE_MS;
const DAY_MS = 24 * 60 * MINUTE_MS;

const V = ORDER_FORM_MESSAGES.validation;

export const combosDiscountOf = (combos: SelectedCombo[]) =>
  combos.reduce((sum, combo) => sum + combo.unitDiscount * combo.quantity, 0);

export function computeCheckoutTotals(
  subtotal: number,
  values: Pick<CheckoutValues, 'selectedCombos' | 'discounts' | 'deliveryMethod' | 'deliveryFee'>,
): CheckoutTotals {
  const combosDiscount = combosDiscountOf(values.selectedCombos);
  const manualDiscount = values.discounts.reduce((sum, item) => sum + item.amount, 0);
  const totalDiscount = Math.min(combosDiscount + manualDiscount, subtotal);
  const deliveryFee = values.deliveryMethod === 'DELIVERY' ? Number(values.deliveryFee || 0) : 0;

  return {
    combosDiscount,
    manualDiscount,
    totalDiscount,
    deliveryFee,
    total: Math.max(0, subtotal - totalDiscount + deliveryFee),
  };
}

/** The longest preparation time in the cart: a scheduled order must leave at least that. */
export const maxPrepTimeOf = (items: CheckoutItem[]) =>
  Math.max(...items.map((item) => item.prepTimeMinutes), 0);

function validateDiscount(subtotal: number, totals: CheckoutTotals, errors: OrderFormErrors) {
  if (totals.combosDiscount + totals.manualDiscount > subtotal) {
    errors.discount = V.discountAboveSubtotal;
  } else if (subtotal - totals.combosDiscount - totals.manualDiscount + totals.deliveryFee <= 0) {
    errors.discount = V.totalNotPositive;
  }
}

function validateSchedule(values: CheckoutValues, nowMs: number, errors: OrderFormErrors) {
  if (values.scheduleMode === 'now') return;

  if (!values.scheduledFor) {
    errors.scheduledFor = V.scheduleRequired;
    return;
  }

  const selected = new Date(values.scheduledFor).getTime();

  if (values.scheduleMode === 'past') {
    if (selected > nowMs + SCHEDULE_GRACE_MS) errors.scheduledFor = V.pastInFuture;
    else if (selected < nowMs - MAX_BACKDATE_DAYS * DAY_MS) {
      errors.scheduledFor = V.maxBackdate(MAX_BACKDATE_DAYS);
    }
    return;
  }

  if (selected < nowMs - SCHEDULE_GRACE_MS) errors.scheduledFor = V.scheduleBeforeNow;
  else if (selected > nowMs + MAX_SCHEDULE_DAYS * DAY_MS) {
    errors.scheduledFor = V.maxScheduleDays(MAX_SCHEDULE_DAYS);
  }
}

/** Client-side checks; the API repeats them and has the last word. */
export function validateCheckout(
  values: CheckoutValues,
  subtotal: number,
  nowMs = Date.now(),
): OrderFormErrors {
  const errors: OrderFormErrors = {};
  const totals = computeCheckoutTotals(subtotal, values);

  const phoneError = validatePhone(values.customerPhone, values.deliveryMethod === 'DELIVERY');
  if (phoneError) errors.customerPhone = phoneError;

  validateDeliveryFields(values, errors);
  validateDiscount(subtotal, totals, errors);
  validateSchedule(values, nowMs, errors);

  return errors;
}

/** The POST /orders body. "Now" is stamped at submit time; a past sale also sets recordedAt. */
export function buildCreateOrderInput(
  values: CheckoutValues,
  items: CheckoutItem[],
  total: number,
  now = new Date(),
): CreateOrderInput {
  const phone = values.customerPhone.trim();
  const name = values.customerName.trim();
  const isDelivery = values.deliveryMethod === 'DELIVERY';
  const scheduledFor =
    values.scheduleMode === 'now' ? now.toISOString() : new Date(values.scheduledFor).toISOString();

  return {
    ...(hasPhoneValue(phone) ? { customerPhone: phone } : {}),
    ...(name ? { customerName: name } : {}),
    ...(values.eventId ? { eventId: values.eventId } : {}),
    items: items.map(({ productId, quantity }) => ({ productId, quantity })),
    ...(values.selectedCombos.length > 0
      ? { combos: values.selectedCombos.map(({ comboId, quantity }) => ({ comboId, quantity })) }
      : {}),
    deliveryMethod: values.deliveryMethod,
    ...(isDelivery
      ? {
          deliveryAddress: values.deliveryAddress.trim(),
          deliveryNotes: values.deliveryNotes.trim() || undefined,
          deliveryFee: Number(values.deliveryFee),
        }
      : {}),
    ...(values.discounts.length > 0 ? { discounts: values.discounts } : {}),
    scheduledFor,
    ...(values.scheduleMode === 'past' ? { recordedAt: scheduledFor } : {}),
    initialStatus: values.initialStatus,
    // Without an explicit split, the whole total was paid with an unspecified method.
    ...(!values.isUnpaid
      ? {
          initialPayments:
            values.payments.length > 0
              ? values.payments
              : [{ method: 'UNSPECIFIED' as const, amount: total }],
        }
      : {}),
  };
}
