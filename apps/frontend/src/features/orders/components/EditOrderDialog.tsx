import { useEffect, useState, type SubmitEvent } from 'react';
import { AlertTriangle, MapPin, ReceiptText, Tag, User } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../hooks/useRequest';
import { toast } from '../../../lib/toast.store';
import { formatCurrency } from '../../../utils/currency';
import { catalogApi } from '../../catalog/catalog.api';
import { ordersApi } from '../orders.api';
import type { DeliveryMethod, OrderDetail, PaymentMethod, UpdateOrderInput } from '../orders.types';
import { formatOrderNumber } from '../orders.utils';
import {
  EditOrderItemsSection,
  type EditableCatalogProduct,
  type EditableOrderItem,
} from './EditOrderItemsSection';

export type { EditableCatalogProduct };

const MIN_DELIVERY_ADDRESS_LENGTH = 10;

const REFUND_METHOD_OPTIONS: readonly { value: PaymentMethod; label: string }[] = [
  { value: 'CASH', label: 'Efectivo' },
  { value: 'BANK_TRANSFER', label: 'Transferencia' },
  { value: 'CARD', label: 'Tarjeta' },
];

interface EditOrderDialogProps {
  order: OrderDetail;
  /** Optional list of active catalog products to allow adding new items. */
  availableProducts?: EditableCatalogProduct[];
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
}

interface EditOrderRefundSectionProps {
  refundAmount: number;
  refundMethod: PaymentMethod;
  refundConfirmed: boolean;
  disabled: boolean;
  onMethodChange: (method: PaymentMethod) => void;
  onConfirmedChange: (confirmed: boolean) => void;
}

function EditOrderRefundSection({
  refundAmount,
  refundMethod,
  refundConfirmed,
  disabled,
  onMethodChange,
  onConfirmedChange,
}: Readonly<EditOrderRefundSectionProps>) {
  return (
    <section className="space-y-3 rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 text-sm text-amber-950">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <div>
          <p className="font-bold">
            Devolución requerida:{' '}
            <span className="tabular-nums">{formatCurrency(refundAmount)}</span>
          </p>
          <p className="mt-0.5 text-xs text-amber-900/80">
            El nuevo total es menor al monto ya abonado. Indica cómo devolviste la diferencia al
            cliente.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {REFUND_METHOD_OPTIONS.map(({ value, label }) => {
          const isSelected = refundMethod === value;
          return (
            <button
              key={value}
              type="button"
              disabled={disabled}
              onClick={() => onMethodChange(value)}
              className={`rounded-lg border px-2.5 py-2 text-xs font-bold transition-colors ${
                isSelected
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-surface-variant/40 bg-surface-container-lowest text-on-surface hover:border-primary/40'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 text-xs font-semibold">
        <input
          type="checkbox"
          checked={refundConfirmed}
          disabled={disabled}
          onChange={(event) => onConfirmedChange(event.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-amber-400 accent-primary"
        />
        <span>
          Confirmo que entregué la devolución de {formatCurrency(refundAmount)} al cliente
        </span>
      </label>
    </section>
  );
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
  refundConfirmed: boolean;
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

  if (params.isBelowPaid && !params.refundConfirmed) {
    return 'Debes confirmar la devolución del excedente antes de guardar.';
  }

  return null;
}

function validateEditOrder(params: {
  scheduledFor: string;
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
  refundConfirmed: boolean;
}): string | null {
  if (!params.scheduledFor || Number.isNaN(new Date(params.scheduledFor).getTime())) {
    return 'Debes indicar una fecha y hora programada válida.';
  }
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
  const [refundMethod, setRefundMethod] = useState<PaymentMethod>('CASH');
  const [refundConfirmed, setRefundConfirmed] = useState(false);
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
  const safeFee = Number.isFinite(numericFee) && numericFee > 0 ? numericFee : 0;
  const numericDiscount = hasFinancials ? Number(discount || 0) : 0;
  const safeDiscount =
    Number.isFinite(numericDiscount) && numericDiscount > 0 ? numericDiscount : 0;
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const nextTotal = Math.max(0, subtotal - safeDiscount + safeFee);
  const isBelowPaid = hasFinancials && nextTotal < confirmedPaid;
  const refundAmount = isBelowPaid ? Math.round((confirmedPaid - nextTotal) * 100) / 100 : 0;
  const nextBalance = Math.max(0, Math.round((nextTotal - confirmedPaid) * 100) / 100);
  const isSaveDisabled = isSubmitting || (isBelowPaid && !refundConfirmed);

  const addableProducts = catalogProducts.filter(
    (product) => !items.some((item) => item.productId === product.id),
  );

  const handleClose = () => {
    if (!isSubmitting) onClose();
  };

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
      refundConfirmed,
      scheduledFor,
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
      deliveryFee: safeFee,
      ...(hasFinancials
        ? {
            discount: safeDiscount,
            discountReason: safeDiscount > 0 ? discountReason.trim() : null,
          }
        : {}),
      ...(isBelowPaid ? { refundConfirmed: true, refundMethod } : {}),
      scheduledFor: new Date(scheduledFor).toISOString(),
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
      reason: reason.trim() || null,
    };

    setIsSubmitting(true);
    try {
      await ordersApi.update(order.id, input);
      await onUpdated();
      toast.success(`Pedido ${formatOrderNumber(order)} actualizado.`);
      onClose();
    } catch (err: unknown) {
      setError(toApiError(err, 'No se pudo actualizar el pedido.').message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog title={`Editar pedido ${formatOrderNumber(order)}`} size="lg" onClose={handleClose}>
      <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-5">
        {/* Cliente y programación */}
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-on-surface">
            <User className="h-4 w-4 text-primary" aria-hidden="true" />
            Cliente y fecha
          </h3>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField id="edit-customer-name" label="Nombre del cliente">
              {(aria) => (
                <input
                  id="edit-customer-name"
                  type="text"
                  {...aria}
                  disabled={isSubmitting}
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
                  disabled={isSubmitting}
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
                    disabled={isSubmitting}
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    required
                    className={FORM_CONTROL_CLASS}
                  />
                )}
              </FormField>
            </div>
          </div>
        </section>

        {/* Modalidad de entrega */}
        <section className="space-y-3 border-t border-surface-variant/20 pt-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-on-surface">
            <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
            Modalidad de entrega
          </h3>

          <div className="grid grid-cols-2 gap-2.5">
            {(['PICKUP', 'DELIVERY'] as const).map((method) => {
              const isSelected = deliveryMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setDeliveryMethod(method)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition-all active:scale-95 disabled:opacity-50 ${
                    isSelected
                      ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary'
                      : 'border-surface-variant/40 bg-surface-container-lowest text-on-surface hover:bg-surface-variant/10'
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
                      disabled={isSubmitting}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Calle, número, barrio…"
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
                    disabled={isSubmitting}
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
                      disabled={isSubmitting}
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      placeholder="Apto, portería, indicaciones…"
                      className={FORM_CONTROL_CLASS}
                    />
                  )}
                </FormField>
              </div>
            </div>
          )}
        </section>

        {/* Productos */}
        <EditOrderItemsSection
          items={items}
          addableProducts={addableProducts}
          showPrices={hasFinancials}
          disabled={isSubmitting}
          onQuantityChange={handleQuantityChange}
          onRemoveItem={handleRemoveItem}
          onAddProduct={handleAddProduct}
        />

        {/* Descuento */}
        {hasFinancials && (
          <section className="space-y-3 border-t border-surface-variant/20 pt-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-on-surface">
              <Tag className="h-4 w-4 text-primary" aria-hidden="true" />
              Descuento
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormField id="edit-order-discount" label="Monto">
                {(aria) => (
                  <input
                    id="edit-order-discount"
                    type="number"
                    min={0}
                    max={subtotal}
                    step={500}
                    {...aria}
                    disabled={isSubmitting}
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
                      placeholder="Ej. Combo galleta + granizado"
                      disabled={isSubmitting || safeDiscount <= 0}
                      className={FORM_CONTROL_CLASS}
                    />
                  )}
                </FormField>
              </div>
            </div>
          </section>
        )}

        {/* Resumen financiero */}
        {hasFinancials && (
          <section className="space-y-2 rounded-xl border border-surface-variant/25 bg-surface-container-low/60 p-4 text-sm tabular-nums">
            <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
              <ReceiptText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Resumen del pedido
            </h3>

            {(safeDiscount > 0 || safeFee > 0) && (
              <div className="flex items-center justify-between text-xs text-on-surface-variant">
                <span>Subtotal</span>
                <span className="font-semibold text-on-surface">{formatCurrency(subtotal)}</span>
              </div>
            )}

            {safeDiscount > 0 && (
              <div className="flex items-center justify-between gap-2 text-xs text-primary">
                <span className="truncate font-semibold">Descuento</span>
                <span className="shrink-0 font-bold">-{formatCurrency(safeDiscount)}</span>
              </div>
            )}

            {safeFee > 0 && (
              <div className="flex items-center justify-between text-xs text-on-surface-variant">
                <span>Domicilio</span>
                <span className="font-semibold text-on-surface">{formatCurrency(safeFee)}</span>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-surface-variant/20 pt-2 text-base font-black text-on-surface">
              <span>Nuevo total</span>
              <span>{formatCurrency(nextTotal)}</span>
            </div>

            {confirmedPaid > 0 && (
              <>
                <div className="flex items-center justify-between text-xs text-on-surface-variant">
                  <span>Abonado</span>
                  <span className="font-semibold text-on-surface">
                    {formatCurrency(confirmedPaid)}
                  </span>
                </div>
                {!isBelowPaid && (
                  <div className="flex items-center justify-between text-xs text-on-surface-variant">
                    <span>Saldo pendiente</span>
                    <span
                      className={`font-bold ${
                        nextBalance > 0 ? 'text-primary' : 'text-on-surface-variant'
                      }`}
                    >
                      {formatCurrency(nextBalance)}
                    </span>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* Devolución parcial si el nuevo total queda por debajo de lo abonado */}
        {isBelowPaid && (
          <EditOrderRefundSection
            refundAmount={refundAmount}
            refundMethod={refundMethod}
            refundConfirmed={refundConfirmed}
            disabled={isSubmitting}
            onMethodChange={setRefundMethod}
            onConfirmedChange={setRefundConfirmed}
          />
        )}

        {/* Motivo de auditoría */}
        <section className="border-t border-surface-variant/20 pt-5">
          <FormField id="edit-order-reason" label="Motivo del cambio (opcional)">
            {(aria) => (
              <input
                id="edit-order-reason"
                type="text"
                {...aria}
                disabled={isSubmitting}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej. El cliente agregó un producto o cambió la dirección"
                className={FORM_CONTROL_CLASS}
              />
            )}
          </FormField>
        </section>

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isSaveDisabled}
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
