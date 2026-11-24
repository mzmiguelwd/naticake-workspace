import { useState, type SubmitEvent } from 'react';

import { ApiError } from '../../../../lib/http';
import { useCustomerSearch } from '../../../customers/customers.hooks';
import { ordersApi } from '../../../orders/orders.api';
import type {
  CreateOrderInput,
  CreatedOrder,
  DeliveryMethod,
  InitialOrderStatus,
  PaymentEntry,
} from '../../../orders/orders.types';
import { CheckoutCustomer } from './CheckoutCustomer';
import { CheckoutDelivery } from './CheckoutDelivery';
import { CheckoutPayment } from './CheckoutPayment';
import { CheckoutSchedule } from './CheckoutSchedule';
import { CheckoutSuccess } from './CheckoutSuccess';
import { useEvents } from '../../../events/events.hooks';
import { CheckoutEvent } from './CheckoutEvent';
import { Clock, PackageCheck } from 'lucide-react';

const COLOMBIA_DIAL_CODE = '+57';
const COLOMBIA_LOCAL_DIGITS = 10;
const MIN_E164_DIGITS = 8;
const MAX_E164_DIGITS = 15;
const MIN_DELIVERY_ADDRESS_LENGTH = 10;
const MAX_SCHEDULE_DAYS = 30;
const MS_PER_MINUTE = 60_000;
const SCHEDULE_GRACE_MS = 2 * MS_PER_MINUTE;
const MS_PER_DAY = 86_400_000;

type CheckoutItem = {
  productId: string;
  name: string;
  quantity: number;
  prepTimeMinutes: number;
};

type OrderCheckoutPanelProps = {
  items: CheckoutItem[];
  subtotal: number;
  onOrderCreated: () => void;
  onStartNewOrder: () => void;
};

type CheckoutFormValues = {
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  deliveryFee: string;
  isImmediate: boolean;
  scheduledFor: string;
  maxPrepTime: number;
};

function extractDigits(value: string): string {
  return value.replace(/\D/g, '');
}

function hasPhoneValue(phone: string): boolean {
  const digits = extractDigits(phone);
  return digits.length > 0 && phone.trim() !== COLOMBIA_DIAL_CODE;
}

function validatePhone(phone: string, isRequired: boolean): string | null {
  const trimmed = phone.trim();
  const phoneProvided = hasPhoneValue(trimmed);

  if (!phoneProvided) {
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

function validateCheckoutForm(values: CheckoutFormValues): Record<string, string> {
  const errors: Record<string, string> = {};

  const phoneError = validatePhone(values.customerPhone, values.deliveryMethod === 'DELIVERY');
  if (phoneError) {
    errors.customerPhone = phoneError;
  }

  if (values.deliveryMethod === 'DELIVERY') {
    if (values.deliveryAddress.trim().length < MIN_DELIVERY_ADDRESS_LENGTH) {
      errors.deliveryAddress = `Debe tener al menos ${MIN_DELIVERY_ADDRESS_LENGTH} caracteres.`;
    }

    const fee = Number(values.deliveryFee);
    if (values.deliveryFee.trim() === '' || !Number.isFinite(fee) || fee < 0) {
      errors.deliveryFee = 'Tarifa inválida.';
    }
  }

  if (!values.isImmediate) {
    if (!values.scheduledFor) {
      errors.scheduledFor = 'Selecciona la fecha y hora.';
    } else {
      const selectedTime = new Date(values.scheduledFor).getTime();
      const now = Date.now();

      if (selectedTime < now + values.maxPrepTime * MS_PER_MINUTE - SCHEDULE_GRACE_MS) {
        errors.scheduledFor = 'Tiempo de preparación insuficiente.';
      } else if (selectedTime > now + MAX_SCHEDULE_DAYS * MS_PER_DAY) {
        errors.scheduledFor = `Máximo ${MAX_SCHEDULE_DAYS} días.`;
      }
    }
  }

  return errors;
}

export function OrderCheckoutPanel({
  items,
  subtotal,
  onOrderCreated,
  onStartNewOrder,
}: Readonly<OrderCheckoutPanelProps>) {
  const customerSearch = useCustomerSearch();

  const { events: activeEvents } = useEvents(true);
  const [selectedEventId, setSelectedEventId] = useState<string | undefined>(undefined);
  const effectiveEventId = selectedEventId ?? activeEvents[0]?.id ?? '';

  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [selectedCustomerPhone, setSelectedCustomerPhone] = useState<string | null>(null);

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('PICKUP');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [deliveryFee, setDeliveryFee] = useState('');

  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [isImmediate, setIsImmediate] = useState(true);
  const [scheduledFor, setScheduledFor] = useState('');
  const [initialStatus, setInitialStatus] = useState<InitialOrderStatus>('PENDING');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);

  const maxPrepTime = Math.max(...items.map((item) => item.prepTimeMinutes), 0);
  const totalAmount = subtotal + (deliveryMethod === 'DELIVERY' ? Number(deliveryFee || 0) : 0);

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
    }
    setFieldErrors((curr) => ({
      ...curr,
      customerPhone: '',
      deliveryAddress: '',
      deliveryFee: '',
    }));
  };

  const handleImmediateChange = (immediate: boolean) => {
    setIsImmediate(immediate);
    if (!immediate) {
      setInitialStatus('PENDING');
    }
  };

  const handleInitialStatusChange = (status: InitialOrderStatus) => {
    setInitialStatus(status);
    if (status === 'DELIVERED') {
      setIsImmediate(true);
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
      isImmediate,
      scheduledFor,
      maxPrepTime,
    });

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const trimmedPhone = customerPhone.trim();
    const phoneProvided = hasPhoneValue(trimmedPhone);

    const input: CreateOrderInput = {
      ...(phoneProvided ? { customerPhone: trimmedPhone } : {}),
      ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
      ...(effectiveEventId ? { eventId: effectiveEventId } : {}),
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
      deliveryMethod,
      ...(deliveryMethod === 'DELIVERY'
        ? {
            deliveryAddress: deliveryAddress.trim(),
            deliveryNotes: deliveryNotes.trim() || undefined,
            deliveryFee: Number(deliveryFee),
          }
        : {}),
      scheduledFor: isImmediate ? new Date().toISOString() : new Date(scheduledFor).toISOString(),
      initialStatus,
      ...(payments.length > 0 ? { initialPayments: payments } : {}),
    };

    setIsSubmitting(true);
    try {
      const order = await ordersApi.create(input);
      setCreatedOrder(order);
      onOrderCreated();
    } catch (error) {
      if (error instanceof ApiError) {
        setSubmitError(error.message);
        setFieldErrors(
          Object.fromEntries(error.fieldErrors.map(({ field, message }) => [field, message])),
        );
      } else {
        setSubmitError('Ocurrió un error inesperado.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    onStartNewOrder();
    setCreatedOrder(null);
    setCustomerPhone('');
    setCustomerName('');
    setSelectedCustomerPhone(null);
    setDeliveryMethod('PICKUP');
    setDeliveryAddress('');
    setDeliveryNotes('');
    setDeliveryFee('');
    setIsImmediate(true);
    setScheduledFor('');
    setPayments([]);
    setSelectedEventId(undefined);
    setInitialStatus('PENDING');
  };

  if (createdOrder) {
    return (
      <CheckoutSuccess order={createdOrder} isImmediate={isImmediate} onNewOrder={handleReset} />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <CheckoutEvent
        events={activeEvents}
        selectedEventId={effectiveEventId}
        onChange={(value) => {
          setSelectedEventId(value);
          setFieldErrors((curr) => ({ ...curr, eventId: '' }));
        }}
        error={fieldErrors.eventId}
      />

      <CheckoutCustomer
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

      <CheckoutDelivery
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

      <CheckoutPayment total={totalAmount} payments={payments} onChange={setPayments} />

      <CheckoutSchedule
        isImmediate={isImmediate}
        onImmediateChange={handleImmediateChange}
        scheduledFor={scheduledFor}
        onScheduledForChange={setScheduledFor}
        maxPrepTime={maxPrepTime}
        errors={fieldErrors}
      />

      <div className="border-t border-surface-variant/30 pt-5">
        <h3 className="mb-3 text-sm font-bold text-on-surface">Estado inicial del pedido</h3>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleInitialStatusChange('PENDING')}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition-all active:scale-95 ${
              initialStatus === 'PENDING'
                ? 'border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary'
                : 'border-surface-variant/40 text-on-surface hover:bg-surface-variant/10'
            }`}
          >
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Por preparar</span>
          </button>

          <button
            type="button"
            onClick={() => handleInitialStatusChange('DELIVERED')}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition-all active:scale-95 ${
              initialStatus === 'DELIVERED'
                ? 'border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary'
                : 'border-surface-variant/40 text-on-surface hover:bg-surface-variant/10'
            }`}
          >
            <PackageCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Entregado ahora</span>
          </button>
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-xl border border-error/20 bg-error/10 p-3 text-center text-sm font-medium text-error shadow-sm"
        >
          {submitError}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting || items.length === 0}
        className="mt-2 w-full rounded-xl bg-primary px-4 py-4 text-sm font-bold text-on-primary shadow-md transition-transform hover:opacity-90 active:scale-95 disabled:opacity-50"
      >
        {isSubmitting ? 'Procesando...' : 'Confirmar Pedido'}
      </button>
    </form>
  );
}
