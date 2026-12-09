import { type SubmitEvent, useState } from 'react';

import { formatLocalDateTimeInput } from '../../../../utils/date';
import { useCustomerSearch } from '../../../customers/customers.hooks';
import { useEvents } from '../../../events/events.hooks';
import { ordersApi } from '../../../orders/orders.api';
import type {
  CreatedOrder,
  DeliveryMethod,
  InitialOrderStatus,
  OrderDiscountEntry,
} from '../../../orders/orders.types';
import {
  focusFirstErrorField,
  type OrderFormSectionKey,
  sectionWithFirstError,
  toFieldErrorMap,
} from '../../../orders/order-form/order-form.sections';
import type { OrderFormErrors } from '../../../orders/order-form/order-form.validation';
import type { ScheduleMode } from '../../../orders/order-form/OrderScheduleFields';
import { ApiError } from '../../../../lib/http';
import { CHECKOUT_MESSAGES } from '../../pos.constants';
import type { CheckoutItem, CheckoutValues, SelectedCombo } from './checkout.types';
import {
  buildCreateOrderInput,
  computeCheckoutTotals,
  maxPrepTimeOf,
  validateCheckout,
} from './checkout.utils';

const MINUTE_MS = 60_000;
/** A scheduled order is suggested at least this far ahead. */
const MIN_SUGGESTED_LEAD_MINUTES = 30;

const INITIAL_VALUES: Omit<CheckoutValues, 'eventId'> = {
  customerPhone: '',
  customerName: '',
  selectedCombos: [],
  discounts: [],
  deliveryMethod: 'PICKUP',
  deliveryAddress: '',
  deliveryNotes: '',
  deliveryFee: '',
  scheduleMode: 'now',
  scheduledFor: '',
  initialStatus: 'DELIVERED',
  payments: [],
  isUnpaid: false,
};

/** State and rules of the Caja checkout; the view only renders it. */
export function useCheckoutForm(
  items: CheckoutItem[],
  subtotal: number,
  onOrderCreated: (order: CreatedOrder) => void,
) {
  const customerSearch = useCustomerSearch();
  const { events: activeEvents } = useEvents(true);

  const [form, setForm] = useState(INITIAL_VALUES);
  // Undefined until the cashier picks one: the first active event is preselected.
  const [selectedEventId, setSelectedEventId] = useState<string | undefined>(undefined);
  const [selectedCustomerPhone, setSelectedCustomerPhone] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<OrderFormSectionKey | null>(null);
  const [fieldErrors, setFieldErrors] = useState<OrderFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const eventId = selectedEventId ?? activeEvents[0]?.id ?? '';
  const values: CheckoutValues = { ...form, eventId };
  const totals = computeCheckoutTotals(subtotal, values);
  const maxPrepTime = maxPrepTimeOf(items);

  const update = (patch: Partial<typeof form>, clear: string[] = []) => {
    setForm((curr) => ({ ...curr, ...patch }));
    if (clear.length > 0) {
      setFieldErrors((curr) => ({ ...curr, ...Object.fromEntries(clear.map((key) => [key, ''])) }));
    }
  };

  /** A single payment larger than the new total shrinks with it. */
  const fitSinglePayment = (next: Partial<typeof form>) => {
    const nextTotal = computeCheckoutTotals(subtotal, { ...values, ...next }).total;
    const [only] = form.payments;
    if (form.payments.length !== 1 || !only || only.amount <= nextTotal) return {};
    return { payments: nextTotal > 0 ? [{ ...only, amount: nextTotal }] : [] };
  };

  const showErrors = (errors: OrderFormErrors) => {
    setFieldErrors(errors);
    const section = sectionWithFirstError(errors);
    if (section) setOpenSection(section);
    focusFirstErrorField(errors);
  };

  const actions = {
    toggleSection: (key: OrderFormSectionKey) =>
      setOpenSection((curr) => (curr === key ? null : key)),

    changeCombos: (selectedCombos: SelectedCombo[]) =>
      update({ selectedCombos, ...fitSinglePayment({ selectedCombos }) }, ['combos', 'discount']),

    changeDiscounts: (discounts: OrderDiscountEntry[]) =>
      update({ discounts, ...fitSinglePayment({ discounts }) }, ['discount', 'discountReason']),

    changePhone: (customerPhone: string) => {
      update({ customerPhone }, ['customerPhone']);
      setSelectedCustomerPhone(null);
    },

    changeName: (customerName: string) => update({ customerName }),

    selectCustomer: (phone: string) => {
      const customer = customerSearch.data?.data.find((item) => item.phone === phone);
      if (!customer) return;
      update({ customerPhone: customer.phone, customerName: customer.name ?? '' }, [
        'customerPhone',
        'customerName',
      ]);
      setSelectedCustomerPhone(customer.phone);
    },

    /** Pickup clears the delivery fields; delivery means the order still has to be prepared. */
    changeDeliveryMethod: (deliveryMethod: DeliveryMethod) =>
      update(
        deliveryMethod === 'PICKUP'
          ? { deliveryMethod, deliveryAddress: '', deliveryNotes: '', deliveryFee: '' }
          : { deliveryMethod, initialStatus: 'PENDING' },
        ['customerPhone', 'deliveryAddress', 'deliveryFee'],
      ),

    changeAddress: (deliveryAddress: string) => update({ deliveryAddress }),
    changeNotes: (deliveryNotes: string) => update({ deliveryNotes }),
    changeFee: (deliveryFee: string) => update({ deliveryFee }),

    /** Scheduling suggests a time after the longest preparation; a past sale is delivered. */
    changeScheduleMode: (scheduleMode: ScheduleMode) => {
      if (scheduleMode === 'future') {
        const leadMinutes = Math.max(maxPrepTime, MIN_SUGGESTED_LEAD_MINUTES);
        const suggested = new Date(Date.now() + leadMinutes * MINUTE_MS);
        update(
          {
            scheduleMode,
            initialStatus: 'PENDING',
            scheduledFor: formatLocalDateTimeInput(suggested),
          },
          ['scheduledFor'],
        );
      } else if (scheduleMode === 'past') {
        update(
          {
            scheduleMode,
            initialStatus: 'DELIVERED',
            scheduledFor: formatLocalDateTimeInput(new Date()),
          },
          ['scheduledFor'],
        );
      } else {
        update({ scheduleMode, scheduledFor: '' }, ['scheduledFor']);
      }
    },

    changeScheduledFor: (scheduledFor: string) => update({ scheduledFor }),

    /** "Entregado ahora" cannot be scheduled ahead; "Por preparar" cannot be in the past. */
    changeInitialStatus: (initialStatus: InitialOrderStatus) => {
      const conflicts =
        (initialStatus === 'DELIVERED' && form.scheduleMode === 'future') ||
        (initialStatus === 'PENDING' && form.scheduleMode === 'past');
      update(
        conflicts ? { initialStatus, scheduleMode: 'now', scheduledFor: '' } : { initialStatus },
        conflicts ? ['scheduledFor'] : [],
      );
    },

    changeEvent: (id: string) => {
      setSelectedEventId(id);
      setFieldErrors((curr) => ({ ...curr, eventId: '' }));
    },

    changePayments: (payments: CheckoutValues['payments']) => update({ payments }),
    changeUnpaid: (isUnpaid: boolean) => update({ isUnpaid }),

    submit: async (event: SubmitEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSubmitError(null);
      setFieldErrors({});

      const errors = validateCheckout(values, subtotal);
      if (Object.keys(errors).length > 0) {
        showErrors(errors);
        return;
      }

      setIsSubmitting(true);
      try {
        onOrderCreated(await ordersApi.create(buildCreateOrderInput(values, items, totals.total)));
      } catch (error) {
        if (error instanceof ApiError) {
          setSubmitError(error.message);
          showErrors(toFieldErrorMap(error.fieldErrors));
        } else {
          setSubmitError(CHECKOUT_MESSAGES.unexpectedError);
        }
      } finally {
        setIsSubmitting(false);
      }
    },
  };

  return {
    values,
    totals,
    maxPrepTime,
    activeEvents,
    customerSearch,
    selectedCustomerPhone,
    openSection,
    fieldErrors,
    submitError,
    isSubmitting,
    actions,
  };
}
