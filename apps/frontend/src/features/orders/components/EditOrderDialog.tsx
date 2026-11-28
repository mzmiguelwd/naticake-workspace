import { useEffect, useState, type SubmitEvent } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../hooks/useRequest';
import { catalogApi } from '../../catalog/catalog.api';
import { ordersApi } from '../orders.api';
import type { DeliveryMethod, OrderDetail, UpdateOrderInput } from '../orders.types';
import { formatOrderNumber } from '../orders.utils';
import {
  EditOrderItemsSection,
  type EditableCatalogProduct,
  type EditableOrderItem,
} from './EditOrderItemsSection';

export type { EditableCatalogProduct };

const MIN_DELIVERY_ADDRESS_LENGTH = 10;

interface EditOrderDialogProps {
  order: OrderDetail;
  /** Optional list of active catalog products to allow adding new items. */
  availableProducts?: EditableCatalogProduct[];
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
}

function toDatetimeLocalValue(isoDate: string): string {
  const date = new Date(isoDate);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function validateEditDelivery(params: {
  deliveryMethod: DeliveryMethod;
  customerPhone: string;
  deliveryAddress: string;
  numericFee: number;
}): string | null {
  if (params.deliveryMethod !== 'DELIVERY') return null;

  if (!params.customerPhone.trim()) {
    return 'El teléfono del cliente es obligatorio para envíos a domicilio.';
  }
  if (params.deliveryAddress.trim().length < MIN_DELIVERY_ADDRESS_LENGTH) {
    return `La dirección debe tener al menos ${MIN_DELIVERY_ADDRESS_LENGTH} caracteres.`;
  }
  if (!Number.isFinite(params.numericFee) || params.numericFee < 0) {
    return 'La tarifa de domicilio no es válida.';
  }

  return null;
}

function validateEditFinancials(params: {
  hasFinancials: boolean;
  numericDiscount: number;
  discountReason: string;
  subtotal: number;
  nextTotal: number;
  isBelowPaid: boolean;
}): string | null {
  if (params.hasFinancials) {
    if (!Number.isFinite(params.numericDiscount) || params.numericDiscount < 0) {
      return 'El descuento no es válido.';
    }
    if (params.numericDiscount > params.subtotal) {
      return 'El descuento no puede superar el subtotal del pedido.';
    }
    if (params.numericDiscount > 0 && !params.discountReason.trim()) {
      return 'Debes indicar el motivo del descuento.';
    }
    if (params.nextTotal <= 0) {
      return 'El total del pedido debe ser mayor a cero.';
    }
  }

  if (params.isBelowPaid) {
    return 'El nuevo total no puede ser menor al monto ya abonado.';
  }

  return null;
}

function validateEditOrder(params: {
  deliveryMethod: DeliveryMethod;
  customerPhone: string;
  deliveryAddress: string;
  numericFee: number;
  hasFinancials: boolean;
  numericDiscount: number;
  discountReason: string;
  subtotal: number;
  nextTotal: number;
  isBelowPaid: boolean;
}): string | null {
  return validateEditDelivery(params) ?? validateEditFinancials(params);
}

export function EditOrderDialog({
  order,
  availableProducts = [],
  onClose,
  onUpdated,
}: Readonly<EditOrderDialogProps>) {
  const hasFinancials = order.total !== undefined;

  const [customerPhone, setCustomerPhone] = useState(order.customerPhone ?? '');
  const [customerName, setCustomerName] = useState(order.customerName ?? '');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(order.deliveryMethod);
  const [deliveryAddress, setDeliveryAddress] = useState(order.deliveryAddress ?? '');
  const [deliveryNotes, setDeliveryNotes] = useState(order.deliveryNotes ?? '');
  const [deliveryFee, setDeliveryFee] = useState(String(order.deliveryFee ?? 0));
  const [discount, setDiscount] = useState(String(order.discount ?? 0));
  const [discountReason, setDiscountReason] = useState(order.discountReason ?? '');
  const [scheduledFor, setScheduledFor] = useState(toDatetimeLocalValue(order.scheduledFor));
  const [reason, setReason] = useState('');
  const [loadedCatalogProducts, setLoadedCatalogProducts] = useState<EditableCatalogProduct[]>([]);

  const hasProvidedProducts = availableProducts.length > 0;
  const catalogProducts = hasProvidedProducts ? availableProducts : loadedCatalogProducts;

  useEffect(() => {
    if (hasProvidedProducts) return;

    let active = true;
    void catalogApi
      .getMenu()
      .then((menu) => {
        if (!active) return;
        setLoadedCatalogProducts(menu.map(({ id, name, price }) => ({ id, name, price })));
      })
      .catch(() => {
        // Keep existing items editable if the menu fails to load.
      });

    return () => {
      active = false;
    };
  }, [hasProvidedProducts]);

  const [items, setItems] = useState<EditableOrderItem[]>(() =>
    order.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice ?? 0,
    })),
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirmedPaid =
    order.payments?.filter((p) => p.status === 'CONFIRMED').reduce((sum, p) => sum + p.amount, 0) ??
    0;

  const numericFee = deliveryMethod === 'DELIVERY' ? Number(deliveryFee || 0) : 0;
  const numericDiscount = hasFinancials ? Number(discount || 0) : 0;
  const safeDiscount =
    Number.isFinite(numericDiscount) && numericDiscount > 0 ? numericDiscount : 0;
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const nextTotal = Math.max(
    0,
    subtotal - safeDiscount + (Number.isFinite(numericFee) ? numericFee : 0),
  );
  const isBelowPaid = hasFinancials && nextTotal < confirmedPaid;

  const addableProducts = catalogProducts.filter(
    (product) => !items.some((item) => item.productId === product.id),
  );

  const handleQuantityChange = (productId: string, delta: number) => {
    setItems((curr) =>
      curr.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item,
      ),
    );
  };

  const handleRemoveItem = (productId: string) => {
    if (items.length <= 1) return;
    setItems((curr) => curr.filter((item) => item.productId !== productId));
  };

  const handleAddProduct = (productId: string) => {
    const selected = catalogProducts.find((p) => p.id === productId);
    if (!selected) return;

    setItems((curr) => [
      ...curr,
      {
        productId: selected.id,
        name: selected.name,
        quantity: 1,
        unitPrice: selected.price,
      },
    ]);
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const validationError = validateEditOrder({
      deliveryMethod,
      customerPhone,
      deliveryAddress,
      numericFee,
      hasFinancials,
      numericDiscount,
      discountReason,
      subtotal,
      nextTotal,
      isBelowPaid,
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    const input: UpdateOrderInput = {
      customerPhone: customerPhone.trim() || null,
      customerName: customerName.trim() || null,
      deliveryMethod,
      deliveryAddress: deliveryMethod === 'DELIVERY' ? deliveryAddress.trim() : null,
      deliveryNotes: deliveryMethod === 'DELIVERY' ? deliveryNotes.trim() || null : null,
      deliveryFee: numericFee,
      ...(hasFinancials
        ? {
            discount: safeDiscount,
            discountReason: safeDiscount > 0 ? discountReason.trim() : null,
          }
        : {}),
      scheduledFor: new Date(scheduledFor).toISOString(),
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
      reason: reason.trim() || null,
    };

    setIsSubmitting(true);
    try {
      await ordersApi.update(order.id, input);
      await onUpdated();
      onClose();
    } catch (err: unknown) {
      setError(toApiError(err, 'No se pudo actualizar el pedido.').message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog title={`Editar pedido ${formatOrderNumber(order)}`} size="lg" onClose={onClose}>
      <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-6">
        {/* Cliente y fecha */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id="edit-customer-name" label="Nombre del cliente">
            {(aria) => (
              <input
                id="edit-customer-name"
                type="text"
                {...aria}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Cliente mostrador"
                className={FORM_CONTROL_CLASS}
              />
            )}
          </FormField>

          <FormField
            id="edit-customer-phone"
            label={deliveryMethod === 'DELIVERY' ? 'Teléfono *' : 'Teléfono'}
          >
            {(aria) => (
              <input
                id="edit-customer-phone"
                type="tel"
                {...aria}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+573001234567"
                className={FORM_CONTROL_CLASS}
              />
            )}
          </FormField>

          <div className="sm:col-span-2">
            <FormField id="edit-scheduled-for" label="Fecha y hora programada">
              {(aria) => (
                <input
                  id="edit-scheduled-for"
                  type="datetime-local"
                  {...aria}
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  required
                  className={FORM_CONTROL_CLASS}
                />
              )}
            </FormField>
          </div>
        </section>

        {/* Modalidad de entrega */}
        <section className="space-y-3 border-t border-surface-variant/20 pt-5">
          <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            Modalidad de entrega
          </p>
          <div className="grid grid-cols-2 gap-3">
            {(['PICKUP', 'DELIVERY'] as const).map((method) => {
              const isSelected = deliveryMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => setDeliveryMethod(method)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition-all active:scale-95 ${
                    isSelected
                      ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary'
                      : 'border-surface-variant/40 text-on-surface hover:bg-surface-variant/10'
                  }`}
                >
                  {method === 'PICKUP' ? 'Recoge en tienda' : 'Envío a domicilio'}
                </button>
              );
            })}
          </div>

          {deliveryMethod === 'DELIVERY' && (
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <FormField id="edit-delivery-address" label="Dirección *">
                  {(aria) => (
                    <input
                      id="edit-delivery-address"
                      type="text"
                      {...aria}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className={FORM_CONTROL_CLASS}
                    />
                  )}
                </FormField>
              </div>

              <FormField id="edit-delivery-fee" label="Tarifa domicilio">
                {(aria) => (
                  <input
                    id="edit-delivery-fee"
                    type="number"
                    min={0}
                    step={500}
                    {...aria}
                    value={deliveryFee}
                    onChange={(e) => setDeliveryFee(e.target.value)}
                    className={FORM_CONTROL_CLASS}
                  />
                )}
              </FormField>

              <div className="sm:col-span-3">
                <FormField id="edit-delivery-notes" label="Notas de entrega">
                  {(aria) => (
                    <input
                      id="edit-delivery-notes"
                      type="text"
                      {...aria}
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      placeholder="Apto, portería, indicaciones..."
                      className={FORM_CONTROL_CLASS}
                    />
                  )}
                </FormField>
              </div>
            </div>
          )}
        </section>

        {/* Productos y totales */}
        <EditOrderItemsSection
          items={items}
          addableProducts={addableProducts}
          showTotals={hasFinancials}
          nextTotal={nextTotal}
          confirmedPaid={confirmedPaid}
          isBelowPaid={isBelowPaid}
          onQuantityChange={handleQuantityChange}
          onRemoveItem={handleRemoveItem}
          onAddProduct={handleAddProduct}
        />

        {/* Descuento / Combo */}
        {hasFinancials && (
          <section className="grid grid-cols-1 gap-3 border-t border-surface-variant/20 pt-5 sm:grid-cols-3">
            <FormField id="edit-order-discount" label="Descuento">
              {(aria) => (
                <input
                  id="edit-order-discount"
                  type="number"
                  min={0}
                  max={subtotal}
                  step={500}
                  {...aria}
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className={FORM_CONTROL_CLASS}
                />
              )}
            </FormField>

            <div className="sm:col-span-2">
              <FormField
                id="edit-order-discount-reason"
                label={safeDiscount > 0 ? 'Motivo del descuento *' : 'Motivo del descuento'}
              >
                {(aria) => (
                  <input
                    id="edit-order-discount-reason"
                    type="text"
                    maxLength={200}
                    {...aria}
                    value={discountReason}
                    onChange={(e) => setDiscountReason(e.target.value)}
                    placeholder="Ej: Combo galleta + granizado"
                    disabled={safeDiscount <= 0}
                    className={FORM_CONTROL_CLASS}
                  />
                )}
              </FormField>
            </div>
          </section>
        )}

        {/* Motivo de auditoría */}
        <section className="border-t border-surface-variant/20 pt-5">
          <FormField id="edit-order-reason" label="Motivo del cambio (opcional)">
            {(aria) => (
              <input
                id="edit-order-reason"
                type="text"
                {...aria}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej: El cliente agregó un producto / cambió dirección"
                className={FORM_CONTROL_CLASS}
              />
            )}
          </FormField>
        </section>

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || isBelowPaid}
            isLoading={isSubmitting}
            loadingText="Guardando…"
          >
            Guardar cambios
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
