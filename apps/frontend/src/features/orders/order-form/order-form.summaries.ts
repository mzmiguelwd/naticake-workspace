import { formatCatalogPrice } from '../../catalog/catalog.utils';
import { CURRENCY_SYMBOL } from '../../../utils/currency';
import type { DeliveryMethod } from '../orders.types';
import { hasPhoneValue } from './order-form.validation';
import type { ScheduleMode } from './OrderScheduleFields';
import { ORDER_FORM_MESSAGES } from './order-form.constants';

/** One-line summaries shown on the collapsed sections of the order form. */
export function buildSectionSummaries(params: {
  /** Combos picked in the checkout; none when editing (they are part of the discount). */
  selectedCombos: { name: string; quantity: number }[];
  totalDiscount: number;
  discountReason: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  deliveryFeeAmount: number;
  scheduleMode: ScheduleMode;
  scheduledFor: string;
}) {
  const {
    selectedCombos,
    totalDiscount,
    discountReason,
    customerName,
    customerPhone,
    deliveryMethod,
    deliveryFeeAmount,
    scheduleMode,
    scheduledFor,
  } = params;

  let discountSummary: string = ORDER_FORM_MESSAGES.summary.noDiscount;
  if (totalDiscount > 0) {
    const combosLabel = selectedCombos.map((c) => `${c.quantity}× ${c.name}`).join(', ');
    const details = [combosLabel, discountReason.trim()].filter(Boolean).join(' + ');
    const reasonSuffix = details ? ` · ${details}` : '';
    discountSummary = `-${CURRENCY_SYMBOL}${formatCatalogPrice(totalDiscount)}${reasonSuffix}`;
  }

  const hasCustomer = Boolean(customerName.trim() || hasPhoneValue(customerPhone));
  let customerSummary: string =
    deliveryMethod === 'DELIVERY'
      ? ORDER_FORM_MESSAGES.summary.customerRequired
      : ORDER_FORM_MESSAGES.summary.customerOptional;
  if (hasCustomer) {
    const phonePart = hasPhoneValue(customerPhone) ? customerPhone.trim() : '';
    customerSummary = [customerName.trim(), phonePart].filter(Boolean).join(' · ');
  }

  let deliverySummary: string = ORDER_FORM_MESSAGES.summary.pickup;
  if (deliveryMethod === 'DELIVERY') {
    const feeSuffix =
      deliveryFeeAmount > 0 ? ` · +${CURRENCY_SYMBOL}${formatCatalogPrice(deliveryFeeAmount)}` : '';
    deliverySummary = `${ORDER_FORM_MESSAGES.summary.delivery}${feeSuffix}`;
  }

  let scheduleSummary: string = ORDER_FORM_MESSAGES.summary.now;
  if (scheduleMode !== 'now') {
    const formatted = scheduledFor
      ? new Date(scheduledFor).toLocaleString('es-CO', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : ORDER_FORM_MESSAGES.summary.pickDateTime;
    scheduleSummary =
      scheduleMode === 'past' ? ORDER_FORM_MESSAGES.summary.past(formatted) : formatted;
  }

  return { discountSummary, customerSummary, deliverySummary, scheduleSummary, hasCustomer };
}
