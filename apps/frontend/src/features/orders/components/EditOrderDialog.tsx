import { useEffect, useState, type SubmitEvent } from 'react';
import { AlertCircle, Minus, Plus, Trash2 } from 'lucide-react';

import { AppDialog } from '../../../components/ui/AppDialog';
import { toApiError } from '../../../lib/use-request';
import { formatCurrency } from '../../../utils/currency';
import { ordersApi } from '../orders.api';
import { catalogApi } from '../../catalog/catalog.api';
import type { DeliveryMethod, OrderDetail, UpdateOrderInput } from '../orders.types';
import { formatOrderNumber } from '../orders.utils';

const MIN_DELIVERY_ADDRESS_LENGTH = 10;

export interface EditableCatalogProduct {
  id: string;
  name: string;
  price: number;
}

interface EditableItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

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

  const catalogProducts = availableProducts.length > 0 ? availableProducts : loadedCatalogProducts;

  useEffect(() => {
    if (availableProducts.length > 0) return;

    let active = true;

    void catalogApi
      .getMenu()
      .then((menu) => {
        if (!active) return;

        const mapped: EditableCatalogProduct[] = menu
          .filter((product) => product.isActive !== false)
          .map((product) => ({
            id: product.id,
            name: product.name,
            price: Number(product.price),
          }));

        setLoadedCatalogProducts(mapped);
      })
      .catch(() => {
        // If menu cannot be loaded (e.g., restricted role), keep existing items editable.
      });

    return () => {
      active = false;
    };
  }, [availableProducts.length]);

  const [items, setItems] = useState<EditableItem[]>(() =>
    order.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice ?? 0,
    })),
  );
  const [productToAdd, setProductToAdd] = useState('');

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

  const handleAddProduct = () => {
    const selected = catalogProducts.find((p) => p.id === productToAdd);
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
    setProductToAdd('');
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
      const apiError = toApiError(err, 'No se pudo actualizar el pedido.');
      setError(apiError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppDialog title={`Editar pedido ${formatOrderNumber(order)}`} size="lg" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Customer & schedule */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="edit-customer-name"
              className="mb-1.5 block text-xs font-bold text-on-surface-variant"
            >
              Nombre del cliente
            </label>
            <input
              id="edit-customer-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Cliente mostrador"
              className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div>
            <label
              htmlFor="edit-customer-phone"
              className="mb-1.5 block text-xs font-bold text-on-surface-variant"
            >
              Teléfono {deliveryMethod === 'DELIVERY' && <span className="text-error">*</span>}
            </label>
            <input
              id="edit-customer-phone"
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+573001234567"
              className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="edit-scheduled-for"
              className="mb-1.5 block text-xs font-bold text-on-surface-variant"
            >
              Fecha y hora programada
            </label>
            <input
              id="edit-scheduled-for"
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              required
              className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </section>

        {/* Delivery method */}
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
                <label
                  htmlFor="edit-delivery-address"
                  className="mb-1.5 block text-xs font-bold text-on-surface-variant"
                >
                  Dirección <span className="text-error">*</span>
                </label>
                <input
                  id="edit-delivery-address"
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-delivery-fee"
                  className="mb-1.5 block text-xs font-bold text-on-surface-variant"
                >
                  Tarifa domicilio
                </label>
                <input
                  id="edit-delivery-fee"
                  type="number"
                  min={0}
                  step={500}
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                  className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="edit-delivery-notes"
                  className="mb-1.5 block text-xs font-bold text-on-surface-variant"
                >
                  Notas de entrega
                </label>
                <input
                  id="edit-delivery-notes"
                  type="text"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Apto, portería, indicaciones..."
                  className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          )}
        </section>

        {/* Items */}
        <section className="space-y-3 border-t border-surface-variant/20 pt-5">
          <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            Productos
          </p>

          <ul className="space-y-2">
            {items.map((item) => (
              <li
                key={item.productId}
                className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/25 bg-surface-container-lowest px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-on-surface">{item.name}</p>
                  {item.unitPrice > 0 && (
                    <p className="text-xs text-on-surface-variant">
                      {formatCurrency(item.unitPrice)} c/u
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(item.productId, -1)}
                    disabled={item.quantity <= 1}
                    aria-label={`Disminuir cantidad de ${item.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-surface-variant/40 text-on-surface hover:bg-surface-variant/15 disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold text-on-surface">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQuantityChange(item.productId, 1)}
                    aria-label={`Aumentar cantidad de ${item.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-surface-variant/40 text-on-surface hover:bg-surface-variant/15"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.productId)}
                    disabled={items.length <= 1}
                    aria-label={`Quitar ${item.name}`}
                    className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-error/80 hover:bg-error/10 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {addableProducts.length > 0 && (
            <div className="flex gap-2">
              <select
                value={productToAdd}
                onChange={(e) => setProductToAdd(e.target.value)}
                aria-label="Seleccionar producto para agregar"
                className="flex-1 rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="">Agregar otro producto...</option>
                {addableProducts.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} ({formatCurrency(product.price)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddProduct}
                disabled={!productToAdd}
                className="rounded-xl border border-primary/20 bg-primary/10 px-3.5 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary/20 disabled:opacity-40"
              >
                Agregar
              </button>
            </div>
          )}

          {order.total !== undefined && (
            <div className="space-y-1 rounded-xl border border-surface-variant/20 bg-surface-container-lowest p-3.5 text-sm">
              <div className="flex justify-between font-black text-on-surface">
                <span>Nuevo total</span>
                <span>{formatCurrency(nextTotal)}</span>
              </div>
              {confirmedPaid > 0 && (
                <div className="flex justify-between text-xs text-on-surface-variant">
                  <span>Ya abonado</span>
                  <span className="font-bold text-emerald-700">
                    {formatCurrency(confirmedPaid)}
                  </span>
                </div>
              )}
              {isBelowPaid && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-error">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  El total no puede quedar por debajo de lo ya abonado.
                </p>
              )}
            </div>
          )}
        </section>

        {/* Audit reason */}
        <section className="border-t border-surface-variant/20 pt-5">
          <label
            htmlFor="edit-order-reason"
            className="mb-1.5 block text-xs font-bold text-on-surface-variant"
          >
            Motivo del cambio (opcional)
          </label>
          <input
            id="edit-order-reason"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ej: El cliente agregó un producto / cambió dirección"
            className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-error/20 bg-error/10 p-3 text-center text-sm font-medium text-error"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-surface-variant/20 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl border border-surface-variant/40 px-4 py-2.5 text-sm font-bold text-on-surface hover:bg-surface-variant/10 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isBelowPaid}
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary shadow-sm transition-transform hover:opacity-90 active:scale-95 disabled:opacity-50"
          >
            {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </AppDialog>
  );
}
