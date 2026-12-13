import type { OrderFormErrors } from './order-form.validation';

/** Collapsible sections of the order form, in the order the checkout shows them. */
export type OrderFormSectionKey = 'discount' | 'customer' | 'delivery' | 'schedule' | 'event';

/** The section to open so the first problem is visible. */
export function sectionWithFirstError(errors: OrderFormErrors): OrderFormSectionKey | null {
  if (errors.combos || errors.discount || errors.discountReason) return 'discount';
  if (errors.customerPhone || errors.customerName) return 'customer';
  if (errors.deliveryAddress || errors.deliveryNotes || errors.deliveryFee) return 'delivery';
  if (errors.scheduledFor) return 'schedule';
  if (errors.eventId) return 'event';
  return null;
}

/** DOM id of the input behind each API field, in the order they appear on screen. */
const ERROR_FIELD_IDS: Record<string, string> = {
  discount: 'checkout-discount-amount',
  discountReason: 'checkout-discount-reason',
  customerPhone: 'order-phone',
  customerName: 'order-name',
  deliveryAddress: 'delivery-address',
  deliveryNotes: 'delivery-notes',
  deliveryFee: 'delivery-fee',
  scheduledFor: 'scheduled-for',
  eventId: 'checkout-event',
  initialPayments: 'checkout-payment-amount',
};

/** Scrolls to and focuses the first field with an error. */
export function focusFirstErrorField(errors: OrderFormErrors): void {
  const firstKey = Object.keys(ERROR_FIELD_IDS).find((key) => Boolean(errors[key]));
  if (!firstKey) return;

  // Wait one frame so the section that holds the field is open before scrolling.
  requestAnimationFrame(() => {
    const element = document.getElementById(ERROR_FIELD_IDS[firstKey]);
    if (!element) return;
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    element.focus({ preventScroll: true });
  });
}

/** API field errors ({ field, message }[]) as the form keeps them. */
export function toFieldErrorMap(
  fieldErrors: { field: string; message: string }[],
): OrderFormErrors {
  return Object.fromEntries(fieldErrors.map(({ field, message }) => [field, message]));
}
