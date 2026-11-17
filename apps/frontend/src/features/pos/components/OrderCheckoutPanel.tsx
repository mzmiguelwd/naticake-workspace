import { useState, type SubmitEvent } from 'react';

import { ApiError } from '../../../lib/http';
import { useCustomerSearch } from '../../customers/customers.hooks';
import { ordersApi } from '../../orders/orders.api';
import type { CreateOrderInput, CreatedOrder, DeliveryMethod } from '../../orders/orders.types';
import { CheckoutCustomer } from './checkout/CheckoutCustomer';
import { CheckoutDelivery } from './checkout/CheckoutDelivery';
import { CheckoutPayment, type PaymentEntry } from './checkout/CheckoutPayment';
import { CheckoutSchedule } from './checkout/CheckoutSchedule';
import { CheckoutSuccess } from './checkout/CheckoutSuccess';

const MAX_SCHEDULE_DAYS = 30;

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

export function OrderCheckoutPanel({
  items,
  subtotal,
  onOrderCreated,
  onStartNewOrder,
}: Readonly<OrderCheckoutPanelProps>) {
  const customerSearch = useCustomerSearch();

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

  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);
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
    setFieldErrors((curr) => ({ ...curr, deliveryAddress: '', deliveryFee: '' }));
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const errors: Record<string, string> = {};

    if (!customerPhone.startsWith('+57') || customerPhone.length !== 13) {
      errors.customerPhone = 'Ingresa un número celular de 10 dígitos.';
    }

    if (deliveryMethod === 'DELIVERY') {
      if (deliveryAddress.trim().length < 10)
        errors.deliveryAddress = 'Debe tener al menos 10 caracteres.';
      const fee = Number(deliveryFee);
      if (deliveryFee.trim() === '' || !Number.isFinite(fee) || fee < 0)
        errors.deliveryFee = 'Tarifa inválida.';
    }

    if (!isImmediate) {
      if (!scheduledFor) {
        errors.scheduledFor = 'Selecciona la fecha y hora.';
      } else {
        const selectedTime = new Date(scheduledFor).getTime();
        const now = Date.now();
        if (selectedTime < now + maxPrepTime * 60000 - 120000)
          errors.scheduledFor = 'Tiempo de preparación insuficiente.';
        else if (selectedTime > now + MAX_SCHEDULE_DAYS * 86400000)
          errors.scheduledFor = 'Máximo 30 días.';
      }
    }

    if (Object.keys(errors).length > 0) return setFieldErrors(errors);

    const input: CreateOrderInput = {
      customerPhone: customerPhone.trim(),
      ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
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
      } else setSubmitError('Ocurrió un error inesperado.');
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
  };

  if (createdOrder)
    return (
      <CheckoutSuccess order={createdOrder} isImmediate={isImmediate} onNewOrder={handleReset} />
    );

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-surface-container-lowest p-2">
      <CheckoutCustomer
        searchHook={customerSearch}
        phone={customerPhone}
        onPhoneChange={handlePhoneChange}
        name={customerName}
        onNameChange={setCustomerName}
        selectedPhone={selectedCustomerPhone}
        onSelect={handleSelectCustomer}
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
        onImmediateChange={setIsImmediate}
        scheduledFor={scheduledFor}
        onScheduledForChange={setScheduledFor}
        maxPrepTime={maxPrepTime}
        errors={fieldErrors}
      />

      {submitError && (
        <div
          role="alert"
          className="rounded-xl bg-error/10 border border-error/20 p-3 text-sm font-medium text-error text-center shadow-sm"
        >
          {submitError}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting || items.length === 0}
        className="w-full rounded-xl bg-primary px-4 py-4 text-sm font-bold text-on-primary shadow-md transition-transform active:scale-95 hover:opacity-90 disabled:opacity-50 mt-2"
      >
        {isSubmitting ? 'Procesando...' : 'Confirmar Pedido'}
      </button>
    </form>
  );
}
