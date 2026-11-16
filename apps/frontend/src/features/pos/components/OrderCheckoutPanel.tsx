import { useState } from 'react';

import { ApiError } from '../../../lib/http';
import { formatCatalogPrice } from '../../catalog/catalog.utils';
import { CustomerCard } from '../../customers/components/CustomerCard';
import { CustomerSearchInput } from '../../customers/components/CustomerSearchInput';
import { useCustomerSearch } from '../../customers/customers.hooks';
import type { CustomerListItem } from '../../customers/customers.types';
import { ordersApi } from '../../orders/orders.api';
import type { CreateOrderInput, CreatedOrder, DeliveryMethod } from '../../orders/orders.types';
import { CURRENCY_SYMBOL } from '../pos.constants';

const MAX_SCHEDULE_DAYS = 30;
const MIN_PHONE_LENGTH = 8;

type CheckoutItem = {
  productId: string;
  name: string;
  quantity: number;
  prepTimeMinutes: number;
};

type OrderCheckoutPanelProps = {
  items: CheckoutItem[];
  onOrderCreated: () => void;
  onStartNewOrder: () => void;
};

function formatPrice(value: number): string {
  return `${CURRENCY_SYMBOL}${formatCatalogPrice(value)}`;
}

export function OrderCheckoutPanel({
  items,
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

  const [scheduledFor, setScheduledFor] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);

  const maxPrepTime = Math.max(...items.map((item) => item.prepTimeMinutes), 0);

  const selectCustomer = (phone: string) => {
    const customer = customerSearch.data?.data.find((item) => item.phone === phone);

    if (!customer) return;

    setCustomerPhone(customer.phone);
    setCustomerName(customer.name ?? '');
    setSelectedCustomerPhone(customer.phone);
    setFieldErrors((current) => ({
      ...current,
      customerPhone: '',
      customerName: '',
    }));
  };

  const changeCustomerPhone = (value: string) => {
    setCustomerPhone(value);
    setSelectedCustomerPhone(null);
    setFieldErrors((current) => ({ ...current, customerPhone: '' }));
  };

  const handleDeliveryMethodChange = (method: DeliveryMethod) => {
    setDeliveryMethod(method);

    if (method === 'PICKUP') {
      setDeliveryAddress('');
      setDeliveryNotes('');
      setDeliveryFee('');
    }

    setFieldErrors((current) => ({
      ...current,
      deliveryAddress: '',
      deliveryFee: '',
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSubmitError(null);
    setFieldErrors({});

    const errors: Record<string, string> = {};

    if (customerPhone.trim().length < MIN_PHONE_LENGTH) {
      errors.customerPhone = 'Ingresa un teléfono internacional válido.';
    }

    if (deliveryMethod === 'DELIVERY') {
      if (deliveryAddress.trim().length < 10) {
        errors.deliveryAddress = 'La dirección debe tener al menos 10 caracteres.';
      }

      const fee = Number(deliveryFee);

      if (deliveryFee.trim() === '' || !Number.isFinite(fee) || fee < 0) {
        errors.deliveryFee = 'Ingresa una tarifa de domicilio válida.';
      }
    }

    if (!scheduledFor) {
      errors.scheduledFor = 'Selecciona la fecha y hora del pedido.';
    }

    if (scheduledFor) {
      const selectedTime = new Date(scheduledFor).getTime();
      const now = Date.now();
      const earliestTime = now + maxPrepTime * 60_000;
      const latestTime = now + MAX_SCHEDULE_DAYS * 24 * 60 * 60_000;

      if (!Number.isFinite(selectedTime)) {
        errors.scheduledFor = 'La fecha y hora no son válidas.';
      } else if (selectedTime < earliestTime) {
        errors.scheduledFor = `El pedido requiere al menos ${maxPrepTime} minutos de preparación.`;
      } else if (selectedTime > latestTime) {
        errors.scheduledFor = 'No puedes programar pedidos con más de 30 días de anticipación.';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const input: CreateOrderInput = {
      customerPhone: customerPhone.trim(),
      ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
      deliveryMethod,
      ...(deliveryMethod === 'DELIVERY'
        ? {
            deliveryAddress: deliveryAddress.trim(),
            ...(deliveryNotes.trim() ? { deliveryNotes: deliveryNotes.trim() } : {}),
            deliveryFee: Number(deliveryFee),
          }
        : {}),
      scheduledFor: new Date(scheduledFor).toISOString(),
    };

    setIsSubmitting(true);

    try {
      const order = await ordersApi.create(input);

      setCreatedOrder(order);
      onOrderCreated();
    } catch (error) {
      if (error instanceof ApiError) {
        setSubmitError(error.message);

        const apiFieldErrors = Object.fromEntries(
          error.fieldErrors.map(({ field, message }) => [field, message]),
        );

        setFieldErrors(apiFieldErrors);
      } else {
        setSubmitError('No se pudo crear el pedido. Inténtalo nuevamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <section className="mx-4 mb-6 rounded-2xl border border-primary/30 bg-surface-container-lowest p-5 shadow-sm">
        <h2 className="text-lg font-bold text-primary">¡Pedido creado!</h2>

        <p className="mt-2 text-sm text-on-surface-variant">Número de pedido</p>
        <p className="text-3xl font-bold text-on-surface">#{createdOrder.orderNumber}</p>

        <div className="mt-4 space-y-2 border-t border-surface-variant/30 pt-4 text-sm">
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Subtotal</span>
            <strong>{formatPrice(createdOrder.subtotal)}</strong>
          </div>

          <div className="flex justify-between">
            <span className="text-on-surface-variant">Domicilio</span>
            <strong>{formatPrice(createdOrder.deliveryFee)}</strong>
          </div>

          <div className="flex justify-between text-base">
            <span className="font-bold">Total</span>
            <strong className="text-primary">{formatPrice(createdOrder.total)}</strong>
          </div>
        </div>

        <p className="mt-3 text-xs text-on-surface-variant">
          Programado para: {new Date(createdOrder.scheduledFor).toLocaleString('es-CO')}
        </p>

        <button
          type="button"
          onClick={() => {
            onStartNewOrder();
            setCreatedOrder(null);
            setCustomerPhone('');
            setCustomerName('');
            setSelectedCustomerPhone(null);
            setDeliveryMethod('PICKUP');
            setDeliveryAddress('');
            setDeliveryNotes('');
            setDeliveryFee('');
          }}
          className="mt-5 w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition-colors hover:opacity-90"
        >
          Crear otro pedido
        </button>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-4 mb-6 space-y-5 rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-4 shadow-sm"
    >
      <div>
        <h2 className="font-bold text-on-surface">Datos del pedido</h2>
        <p className="mt-1 text-xs text-on-surface-variant">
          Selecciona un cliente existente o registra uno nuevo.
        </p>
      </div>

      <div className="space-y-3">
        <CustomerSearchInput
          value={customerSearch.search}
          onChange={customerSearch.setSearch}
          isSearching={customerSearch.isSearching}
          placeholder="Buscar cliente por teléfono o nombre..."
        />

        {customerSearch.search.trim().length >= 3 && (
          <div className="space-y-2">
            {customerSearch.error && (
              <p className="text-xs text-error">{customerSearch.error.message}</p>
            )}

            {customerSearch.data?.data.map((customer: CustomerListItem) => (
              <CustomerCard
                key={customer.phone}
                customer={customer}
                isSelected={selectedCustomerPhone === customer.phone}
                onSelect={selectCustomer}
              />
            ))}

            {!customerSearch.isSearching &&
              !customerSearch.error &&
              customerSearch.data?.data.length === 0 && (
                <p className="text-xs text-on-surface-variant">
                  No se encontraron clientes. Puedes registrar uno nuevo.
                </p>
              )}
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-semibold text-on-surface" htmlFor="order-phone">
            Teléfono del cliente
          </label>
          <input
            id="order-phone"
            type="tel"
            required
            value={customerPhone}
            onChange={(event) => changeCustomerPhone(event.target.value)}
            placeholder="+57 300 123 4567"
            aria-invalid={Boolean(fieldErrors.customerPhone)}
            className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
          />
          {fieldErrors.customerPhone && (
            <p className="mt-1 text-xs text-error">{fieldErrors.customerPhone}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold text-on-surface" htmlFor="order-name">
            Nombre del cliente (opcional)
          </label>
          <input
            id="order-name"
            type="text"
            maxLength={120}
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            placeholder="Nombre del cliente"
            className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="border-t border-surface-variant/30 pt-4">
        <h3 className="mb-3 text-sm font-bold text-on-surface">Método de entrega</h3>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleDeliveryMethodChange('PICKUP')}
            aria-pressed={deliveryMethod === 'PICKUP'}
            className={`rounded-xl border px-3 py-3 text-sm font-semibold ${
              deliveryMethod === 'PICKUP'
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-surface-variant/40 text-on-surface'
            }`}
          >
            Recogida
          </button>

          <button
            type="button"
            onClick={() => handleDeliveryMethodChange('DELIVERY')}
            aria-pressed={deliveryMethod === 'DELIVERY'}
            className={`rounded-xl border px-3 py-3 text-sm font-semibold ${
              deliveryMethod === 'DELIVERY'
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-surface-variant/40 text-on-surface'
            }`}
          >
            Domicilio
          </button>
        </div>
      </div>

      {deliveryMethod === 'DELIVERY' && (
        <div className="space-y-3">
          <div>
            <label
              className="mb-1 block text-sm font-semibold text-on-surface"
              htmlFor="delivery-address"
            >
              Dirección de entrega
            </label>
            <textarea
              id="delivery-address"
              required
              minLength={10}
              maxLength={500}
              rows={2}
              value={deliveryAddress}
              onChange={(event) => setDeliveryAddress(event.target.value)}
              aria-invalid={Boolean(fieldErrors.deliveryAddress)}
              className="w-full resize-y rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
              placeholder="Dirección completa del domicilio"
            />
            {fieldErrors.deliveryAddress && (
              <p className="mt-1 text-xs text-error">{fieldErrors.deliveryAddress}</p>
            )}
          </div>

          <div>
            <label
              className="mb-1 block text-sm font-semibold text-on-surface"
              htmlFor="delivery-notes"
            >
              Indicaciones adicionales (opcional)
            </label>
            <textarea
              id="delivery-notes"
              maxLength={500}
              rows={2}
              value={deliveryNotes}
              onChange={(event) => setDeliveryNotes(event.target.value)}
              className="w-full resize-y rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
              placeholder="Apartamento, referencias, indicaciones..."
            />
          </div>

          <div>
            <label
              className="mb-1 block text-sm font-semibold text-on-surface"
              htmlFor="delivery-fee"
            >
              Tarifa de domicilio
            </label>
            <input
              id="delivery-fee"
              type="number"
              min="0"
              max="1000000"
              step="0.01"
              required
              value={deliveryFee}
              onChange={(event) => setDeliveryFee(event.target.value)}
              aria-invalid={Boolean(fieldErrors.deliveryFee)}
              className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
              placeholder="0"
            />
            {fieldErrors.deliveryFee && (
              <p className="mt-1 text-xs text-error">{fieldErrors.deliveryFee}</p>
            )}
          </div>
        </div>
      )}

      <div className="border-t border-surface-variant/30 pt-4">
        <label className="mb-1 block text-sm font-semibold text-on-surface" htmlFor="scheduled-for">
          Fecha y hora de entrega o recogida
        </label>
        <input
          id="scheduled-for"
          type="datetime-local"
          required
          value={scheduledFor}
          onChange={(event) => setScheduledFor(event.target.value)}
          aria-invalid={Boolean(fieldErrors.scheduledFor)}
          className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
        />
        {fieldErrors.scheduledFor && (
          <p className="mt-1 text-xs text-error">{fieldErrors.scheduledFor}</p>
        )}
        <p className="mt-1 text-xs text-on-surface-variant">
          Tiempo mínimo estimado de preparación: {maxPrepTime} minutos.
        </p>
      </div>

      <div className="border-t border-surface-variant/30 pt-4">
        <div className="flex justify-between text-sm">
          <span className="text-on-surface-variant">Productos</span>
          <strong>{items.reduce((total, item) => total + item.quantity, 0)}</strong>
        </div>
      </div>

      {submitError && (
        <div role="alert" className="rounded-xl bg-error/10 p-3 text-sm text-error">
          {submitError}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting || items.length === 0}
        className="w-full rounded-xl bg-primary px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? 'Creando pedido...' : 'Crear pedido'}
      </button>
    </form>
  );
}
