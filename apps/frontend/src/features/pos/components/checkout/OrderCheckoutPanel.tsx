import { CalendarClock, Clock, PackageCheck, Sparkles, Tag, Truck, User } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';

import { Button } from '../../../../components/ui/Button';
import { InlineAlert } from '../../../../components/ui/InlineAlert';
import { ApiError } from '../../../../lib/http';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { useCustomerSearch } from '../../../customers/customers.hooks';
import { useEvents } from '../../../events/events.hooks';
import { ordersApi } from '../../../orders/orders.api';
import type {
  CreateOrderInput,
  CreatedOrder,
  DeliveryMethod,
  InitialOrderStatus,
  OrderDiscountEntry,
  PaymentEntry,
} from '../../../orders/orders.types';
import { buildSectionSummaries } from '../../../orders/order-form/order-form.summaries';
import {
  hasPhoneValue,
  validateDeliveryFields,
  validatePhone,
} from '../../../orders/order-form/order-form.validation';
import { OrderCustomerFields } from '../../../orders/order-form/OrderCustomerFields';
import { OrderDeliveryFields } from '../../../orders/order-form/OrderDeliveryFields';
import { OrderEventField } from '../../../orders/order-form/OrderEventField';
import { OrderFormSection } from '../../../orders/order-form/OrderFormSection';
import {
  OrderScheduleFields,
  type ScheduleMode,
} from '../../../orders/order-form/OrderScheduleFields';
import { formatLocalDateTimeInput } from '../../../../utils/date';
import { CURRENCY_SYMBOL } from '../../pos.constants';
import { CheckoutDiscount, type SelectedCombo } from './CheckoutDiscount';
import { CheckoutPayment } from './CheckoutPayment';

const MAX_SCHEDULE_DAYS = 30;
const MAX_BACKDATE_DAYS = 365;
const MS_PER_MINUTE = 60_000;
const SCHEDULE_GRACE_MS = 2 * MS_PER_MINUTE;
const MS_PER_DAY = 86_400_000;

type SectionKey = 'discount' | 'customer' | 'delivery' | 'schedule' | 'event';

type CheckoutItem = {
  productId: string;
  name: string;
  quantity: number;
  prepTimeMinutes: number;
};

type OrderCheckoutPanelProps = {
  items: CheckoutItem[];
  subtotal: number;
  onOrderCreated: (order: CreatedOrder) => void;
};

type CheckoutFormValues = {
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  deliveryFee: string;
  combosDiscount: number;
  discount: number;
  subtotal: number;
  scheduleMode: ScheduleMode;
  scheduledFor: string;
  maxPrepTime: number;
};

function validateDiscount(values: CheckoutFormValues, errors: Record<string, string>) {
  const totalDiscount = values.combosDiscount + values.discount;

  if (totalDiscount > values.subtotal) {
    errors.discount = 'El descuento no puede superar el subtotal.';
    return;
  }

  const feeNumber = values.deliveryMethod === 'DELIVERY' ? Number(values.deliveryFee || 0) : 0;
  if (values.subtotal - totalDiscount + feeNumber <= 0) {
    errors.discount = 'El total del pedido debe ser mayor a cero.';
  }
}

function validateSchedule(values: CheckoutFormValues, errors: Record<string, string>) {
  if (values.scheduleMode === 'now') return;

  if (!values.scheduledFor) {
    errors.scheduledFor = 'Selecciona la fecha y hora.';
    return;
  }

  const selectedTime = new Date(values.scheduledFor).getTime();
  const now = Date.now();

  if (values.scheduleMode === 'past') {
    if (selectedTime > now + SCHEDULE_GRACE_MS) {
      errors.scheduledFor = 'La fecha pasada no puede estar en el futuro.';
    } else if (selectedTime < now - MAX_BACKDATE_DAYS * MS_PER_DAY) {
      errors.scheduledFor = `Máximo ${MAX_BACKDATE_DAYS} días de antigüedad.`;
    }
    return;
  }

  if (selectedTime < now - SCHEDULE_GRACE_MS) {
    errors.scheduledFor = 'La fecha programada debe ser posterior a ahora.';
  } else if (selectedTime > now + MAX_SCHEDULE_DAYS * MS_PER_DAY) {
    errors.scheduledFor = `Máximo ${MAX_SCHEDULE_DAYS} días.`;
  }
}

function validateCheckoutForm(values: CheckoutFormValues): Record<string, string> {
  const errors: Record<string, string> = {};

  const phoneError = validatePhone(values.customerPhone, values.deliveryMethod === 'DELIVERY');
  if (phoneError) errors.customerPhone = phoneError;

  validateDeliveryFields(values, errors);
  validateDiscount(values, errors);
  validateSchedule(values, errors);

  return errors;
}

function getSectionWithFirstError(errors: Record<string, string>): SectionKey | null {
  if (errors.combos || errors.discount || errors.discountReason) return 'discount';
  if (errors.customerPhone || errors.customerName) return 'customer';
  if (errors.deliveryAddress || errors.deliveryNotes || errors.deliveryFee) return 'delivery';
  if (errors.scheduledFor) return 'schedule';
  if (errors.eventId) return 'event';
  return null;
}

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

function focusFirstErrorField(errors: Record<string, string>) {
  const firstKey = Object.keys(ERROR_FIELD_IDS).find((key) => Boolean(errors[key]));
  if (!firstKey) return;

  // Wait one frame so the accordion section mounts before scrolling
  requestAnimationFrame(() => {
    const element = document.getElementById(ERROR_FIELD_IDS[firstKey]);
    if (!element) return;
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    element.focus({ preventScroll: true });
  });
}

function buildCreateOrderInput(params: {
  customerPhone: string;
  customerName: string;
  effectiveEventId: string;
  items: CheckoutItem[];
  selectedCombos: SelectedCombo[];
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  deliveryNotes: string;
  deliveryFee: string;
  discounts: OrderDiscountEntry[];
  scheduleMode: ScheduleMode;
  scheduledFor: string;
  initialStatus: InitialOrderStatus;
  payments: PaymentEntry[];
  isUnpaid: boolean;
  totalAmount: number;
}): CreateOrderInput {
  const trimmedPhone = params.customerPhone.trim();
  const phoneProvided = hasPhoneValue(trimmedPhone);

  return {
    ...(phoneProvided ? { customerPhone: trimmedPhone } : {}),
    ...(params.customerName.trim() ? { customerName: params.customerName.trim() } : {}),
    ...(params.effectiveEventId ? { eventId: params.effectiveEventId } : {}),
    items: params.items.map(({ productId, quantity }) => ({ productId, quantity })),
    ...(params.selectedCombos.length > 0
      ? {
          combos: params.selectedCombos.map(({ comboId, quantity }) => ({ comboId, quantity })),
        }
      : {}),
    deliveryMethod: params.deliveryMethod,
    ...(params.deliveryMethod === 'DELIVERY'
      ? {
          deliveryAddress: params.deliveryAddress.trim(),
          deliveryNotes: params.deliveryNotes.trim() || undefined,
          deliveryFee: Number(params.deliveryFee),
        }
      : {}),
    ...(params.discounts.length > 0 ? { discounts: params.discounts } : {}),
    scheduledFor:
      params.scheduleMode === 'now'
        ? new Date().toISOString()
        : new Date(params.scheduledFor).toISOString(),
    ...(params.scheduleMode === 'past'
      ? { recordedAt: new Date(params.scheduledFor).toISOString() }
      : {}),
    initialStatus: params.initialStatus,
    ...(!params.isUnpaid
      ? {
          initialPayments:
            params.payments.length > 0
              ? params.payments
              : [{ method: 'UNSPECIFIED', amount: params.totalAmount }],
        }
      : {}),
  };
}

export function OrderCheckoutPanel({
  items,
  subtotal,
  onOrderCreated,
}: Readonly<OrderCheckoutPanelProps>) {
  const customerSearch = useCustomerSearch();

  const { events: activeEvents } = useEvents(true);
  const [selectedEventId, setSelectedEventId] = useState<string | undefined>(undefined);
  const effectiveEventId = selectedEventId ?? activeEvents[0]?.id ?? '';

  const [openSection, setOpenSection] = useState<SectionKey | null>(null);

  const [selectedCombos, setSelectedCombos] = useState<SelectedCombo[]>([]);
  const [discounts, setDiscounts] = useState<OrderDiscountEntry[]>([]);

  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [selectedCustomerPhone, setSelectedCustomerPhone] = useState<string | null>(null);

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('PICKUP');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [deliveryFee, setDeliveryFee] = useState('');

  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [isUnpaid, setIsUnpaid] = useState(false);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('now');
  const [scheduledFor, setScheduledFor] = useState('');
  const [initialStatus, setInitialStatus] = useState<InitialOrderStatus>('DELIVERED');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const maxPrepTime = Math.max(...items.map((item) => item.prepTimeMinutes), 0);
  const combosDiscount = selectedCombos.reduce(
    (sum, combo) => sum + combo.unitDiscount * combo.quantity,
    0,
  );
  const manualDiscountTotal = discounts.reduce((sum, item) => sum + item.amount, 0);
  const totalDiscount = Math.min(combosDiscount + manualDiscountTotal, subtotal);
  const deliveryFeeAmount = deliveryMethod === 'DELIVERY' ? Number(deliveryFee || 0) : 0;
  const totalAmount = Math.max(0, subtotal - totalDiscount + deliveryFeeAmount);

  const toggleSection = (key: SectionKey) => {
    setOpenSection((curr) => (curr === key ? null : key));
  };

  const adjustSinglePaymentToTotal = (nextTotal: number) => {
    setPayments((curr) => {
      if (curr.length === 1 && curr[0].amount > nextTotal) {
        return nextTotal > 0 ? [{ ...curr[0], amount: nextTotal }] : [];
      }
      return curr;
    });
  };

  const handleCombosChange = (nextCombos: SelectedCombo[]) => {
    setSelectedCombos(nextCombos);
    setFieldErrors((curr) => ({ ...curr, combos: '', discount: '' }));

    const nextCombosDiscount = nextCombos.reduce(
      (sum, combo) => sum + combo.unitDiscount * combo.quantity,
      0,
    );
    adjustSinglePaymentToTotal(
      Math.max(
        0,
        subtotal - Math.min(nextCombosDiscount + manualDiscountTotal, subtotal) + deliveryFeeAmount,
      ),
    );
  };

  const handleDiscountsChange = (nextDiscounts: OrderDiscountEntry[]) => {
    setDiscounts(nextDiscounts);
    setFieldErrors((curr) => ({ ...curr, discount: '', discountReason: '' }));

    const nextManual = nextDiscounts.reduce((sum, item) => sum + item.amount, 0);
    const nextTotal = Math.max(
      0,
      subtotal - Math.min(combosDiscount + nextManual, subtotal) + deliveryFeeAmount,
    );
    adjustSinglePaymentToTotal(nextTotal);
  };

  const handleSelectCustomer = (phone: string) => {
    const customer = customerSearch.data?.data.find((item) => item.phone === phone);
    if (!customer) return;

    setCustomerPhone(customer.phone);
    setCustomerName(customer.name ?? '');
    setSelectedCustomerPhone(customer.phone);
    setFieldErrors((curr) => ({ ...curr, customerPhone: '', customerName: '' }));
  };

  const handlePhoneChange = (value: string) => {
    setCustomerPhone(value);
    setSelectedCustomerPhone(null);
    setFieldErrors((curr) => ({ ...curr, customerPhone: '' }));
  };

  const handleDeliveryMethodChange = (method: DeliveryMethod) => {
    setDeliveryMethod(method);
    if (method === 'PICKUP') {
      setDeliveryAddress('');
      setDeliveryNotes('');
      setDeliveryFee('');
    } else {
      setInitialStatus('PENDING');
    }
    setFieldErrors((curr) => ({
      ...curr,
      customerPhone: '',
      deliveryAddress: '',
      deliveryFee: '',
    }));
  };

  const handleScheduleModeChange = (mode: ScheduleMode) => {
    setScheduleMode(mode);
    setFieldErrors((curr) => ({ ...curr, scheduledFor: '' }));

    if (mode === 'future') {
      setInitialStatus('PENDING');
      const suggested = new Date(Date.now() + Math.max(maxPrepTime, 30) * MS_PER_MINUTE);
      setScheduledFor(formatLocalDateTimeInput(suggested));
    } else if (mode === 'past') {
      setInitialStatus('DELIVERED');
      setScheduledFor(formatLocalDateTimeInput(new Date()));
    } else {
      setScheduledFor('');
    }
  };

  const handleInitialStatusChange = (status: InitialOrderStatus) => {
    setInitialStatus(status);
    if (status === 'DELIVERED' && scheduleMode === 'future') {
      setScheduleMode('now');
      setScheduledFor('');
      setFieldErrors((curr) => ({ ...curr, scheduledFor: '' }));
    }
    if (status === 'PENDING' && scheduleMode === 'past') {
      setScheduleMode('now');
      setScheduledFor('');
      setFieldErrors((curr) => ({ ...curr, scheduledFor: '' }));
    }
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const errors = validateCheckoutForm({
      customerPhone,
      deliveryMethod,
      deliveryAddress,
      deliveryFee,
      combosDiscount,
      discount: manualDiscountTotal,
      subtotal,
      scheduleMode,
      scheduledFor,
      maxPrepTime,
    });

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const sectionToOpen = getSectionWithFirstError(errors);
      if (sectionToOpen) setOpenSection(sectionToOpen);
      focusFirstErrorField(errors);
      return;
    }

    const input = buildCreateOrderInput({
      customerPhone,
      customerName,
      effectiveEventId,
      items,
      selectedCombos,
      deliveryMethod,
      deliveryAddress,
      deliveryNotes,
      deliveryFee,
      discounts,
      scheduleMode,
      scheduledFor,
      initialStatus,
      payments,
      isUnpaid,
      totalAmount,
    });

    setIsSubmitting(true);
    try {
      const order = await ordersApi.create(input);
      onOrderCreated(order);
    } catch (error) {
      if (error instanceof ApiError) {
        setSubmitError(error.message);
        const mapped = Object.fromEntries(
          error.fieldErrors.map(({ field, message }) => [field, message]),
        );
        setFieldErrors(mapped);
        const sectionToOpen = getSectionWithFirstError(mapped);
        if (sectionToOpen) setOpenSection(sectionToOpen);
        focusFirstErrorField(mapped);
      } else {
        setSubmitError('Ocurrió un error inesperado.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const { discountSummary, customerSummary, deliverySummary, scheduleSummary, hasCustomer } =
    buildSectionSummaries({
      selectedCombos,
      totalDiscount,
      discountReason: discounts.map((d) => d.reason).join(' · '),
      customerName,
      customerPhone,
      deliveryMethod,
      deliveryFeeAmount,
      scheduleMode,
      scheduledFor,
    });

  const selectedEventName = activeEvents.find((ev) => ev.id === effectiveEventId)?.name;

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <div className="space-y-2">
        <OrderFormSection
          title="Combo o descuento"
          summary={discountSummary}
          icon={<Tag className="h-4 w-4" />}
          isOpen={openSection === 'discount'}
          onToggle={() => toggleSection('discount')}
          hasError={Boolean(
            fieldErrors.combos || fieldErrors.discount || fieldErrors.discountReason,
          )}
          isHighlighted={totalDiscount > 0}
        >
          <CheckoutDiscount
            subtotal={subtotal}
            selectedCombos={selectedCombos}
            onCombosChange={handleCombosChange}
            discounts={discounts}
            onDiscountsChange={handleDiscountsChange}
            errors={fieldErrors}
          />
        </OrderFormSection>

        <OrderFormSection
          title="Cliente"
          summary={customerSummary}
          icon={<User className="h-4 w-4" />}
          isOpen={openSection === 'customer'}
          onToggle={() => toggleSection('customer')}
          hasError={Boolean(fieldErrors.customerPhone || fieldErrors.customerName)}
          isHighlighted={hasCustomer}
        >
          <OrderCustomerFields
            searchHook={customerSearch}
            phone={customerPhone}
            onPhoneChange={handlePhoneChange}
            name={customerName}
            onNameChange={setCustomerName}
            selectedPhone={selectedCustomerPhone}
            onSelect={handleSelectCustomer}
            isPhoneRequired={deliveryMethod === 'DELIVERY'}
            errors={fieldErrors}
          />
        </OrderFormSection>

        <OrderFormSection
          title="Entrega"
          summary={deliverySummary}
          icon={<Truck className="h-4 w-4" />}
          isOpen={openSection === 'delivery'}
          onToggle={() => toggleSection('delivery')}
          hasError={Boolean(fieldErrors.deliveryAddress || fieldErrors.deliveryFee)}
          isHighlighted={deliveryMethod === 'DELIVERY'}
        >
          <OrderDeliveryFields
            method={deliveryMethod}
            onMethodChange={handleDeliveryMethodChange}
            address={deliveryAddress}
            onAddressChange={setDeliveryAddress}
            notes={deliveryNotes}
            onNotesChange={setDeliveryNotes}
            fee={deliveryFee}
            onFeeChange={setDeliveryFee}
            errors={fieldErrors}
          />
        </OrderFormSection>

        <OrderFormSection
          title="Programación"
          summary={scheduleSummary}
          icon={<CalendarClock className="h-4 w-4" />}
          isOpen={openSection === 'schedule'}
          onToggle={() => toggleSection('schedule')}
          hasError={Boolean(fieldErrors.scheduledFor)}
          isHighlighted={scheduleMode !== 'now'}
        >
          <OrderScheduleFields
            mode={scheduleMode}
            onModeChange={handleScheduleModeChange}
            scheduledFor={scheduledFor}
            onScheduledForChange={setScheduledFor}
            maxPrepTime={maxPrepTime}
            errors={fieldErrors}
          />
        </OrderFormSection>

        {activeEvents.length > 0 && (
          <OrderFormSection
            title="Evento o feria"
            summary={selectedEventName ?? 'Sin evento asociado'}
            icon={<Sparkles className="h-4 w-4" />}
            isOpen={openSection === 'event'}
            onToggle={() => toggleSection('event')}
            hasError={Boolean(fieldErrors.eventId)}
            isHighlighted={Boolean(effectiveEventId)}
          >
            <OrderEventField
              events={activeEvents}
              selectedEventId={effectiveEventId}
              onChange={(value) => {
                setSelectedEventId(value);
                setFieldErrors((curr) => ({ ...curr, eventId: '' }));
              }}
              error={fieldErrors.eventId}
            />
          </OrderFormSection>
        )}
      </div>

      <CheckoutPayment
        total={totalAmount}
        payments={payments}
        isUnpaid={isUnpaid}
        onChange={setPayments}
        onUnpaidChange={setIsUnpaid}
      />

      <div className="border-t border-surface-variant/25 pt-4">
        <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-on-surface-variant">
          Estado inicial
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleInitialStatusChange('DELIVERED')}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all active:scale-95 ${
              initialStatus === 'DELIVERED'
                ? 'border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary'
                : 'border-surface-variant/40 text-on-surface hover:bg-surface-variant/10'
            }`}
          >
            <PackageCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Entregado ahora</span>
          </button>

          <button
            type="button"
            onClick={() => handleInitialStatusChange('PENDING')}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all active:scale-95 ${
              initialStatus === 'PENDING'
                ? 'border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary'
                : 'border-surface-variant/40 text-on-surface hover:bg-surface-variant/10'
            }`}
          >
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Por preparar</span>
          </button>
        </div>
      </div>

      {submitError && <InlineAlert message={submitError} />}

      <Button
        type="submit"
        disabled={isSubmitting || items.length === 0}
        isLoading={isSubmitting}
        loadingText="Procesando…"
        className="h-12 w-full"
      >
        Confirmar pedido · {CURRENCY_SYMBOL}
        {formatCatalogPrice(totalAmount)}
      </Button>
    </form>
  );
}
