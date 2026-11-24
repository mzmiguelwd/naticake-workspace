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

export function EditOrderDialog({
  order,
  availableProducts = [],
  onClose,
  onUpdated,
}: Readonly<EditOrderDialogProps>) {
  const [customerPhone, setCustomerPhone] = useState(order.customerPhone ?? '');
  const [customerName, setCustomerName] = useState(order.customerName ?? '');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(order.deliveryMethod);
  const [deliveryAddress, setDeliveryAddress] = useState(order.deliveryAddress ?? '');
  const [deliveryNotes, setDeliveryNotes] = useState(order.deliveryNotes ?? '');
  const [deliveryFee, setDeliveryFee] = useState(String(order.deliveryFee ?? 0));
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
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const nextTotal = subtotal + (Number.isFinite(numericFee) ? numericFee : 0);
  const isBelowPaid = order.total !== undefined && nextTotal < confirmedPaid;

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

    if (deliveryMethod === 'DELIVERY') {
      if (!customerPhone.trim()) {
        setError('El teléfono del cliente es obligatorio para envíos a domicilio.');
        return;
      }
      if (deliveryAddress.trim().length < MIN_DELIVERY_ADDRESS_LENGTH) {
        setError(`La dirección debe tener al menos ${MIN_DELIVERY_ADDRESS_LENGTH} caracteres.`);
        return;
      }
      if (!Number.isFinite(numericFee) || numericFee < 0) {
        setError('La tarifa de domicilio no es válida.');
        return;
      }
    }

    if (isBelowPaid) {
      setError('El nuevo total no puede ser menor al monto ya abonado.');
      return;
    }

    const input: UpdateOrderInput = {
      customerPhone: customerPhone.trim() || null,
      customerName: customerName.trim() || null,
      deliveryMethod,
      deliveryAddress: deliveryMethod === 'DELIVERY' ? deliveryAddress.trim() : null,
      deliveryNotes: deliveryMethod === 'DELIVERY' ? deliveryNotes.trim() || null : null,
      deliveryFee: numericFee,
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
          showTotals={order.total !== undefined}
          nextTotal={nextTotal}
          confirmedPaid={confirmedPaid}
          isBelowPaid={isBelowPaid}
          onQuantityChange={handleQuantityChange}
          onRemoveItem={handleRemoveItem}
          onAddProduct={handleAddProduct}
        />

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
