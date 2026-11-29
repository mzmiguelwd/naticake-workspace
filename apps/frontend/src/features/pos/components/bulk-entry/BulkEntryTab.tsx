import { useEffect, useMemo, useState, type SubmitEvent } from 'react';
import { Calendar, Package, Trash2 } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog';
import { FilterSelect } from '../../../../components/ui/FilterSelect';
import { FORM_CONTROL_CLASS, FormField } from '../../../../components/ui/FormField';
import { InlineAlert } from '../../../../components/ui/InlineAlert';
import { SearchInput } from '../../../../components/ui/SearchInput';
import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../../components/ui/states/ErrorState';
import { LoadingState } from '../../../../components/ui/states/LoadingState';
import { toApiError } from '../../../../hooks/useRequest';
import type { MenuProduct } from '../../../catalog/catalog.types';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { eventsApi } from '../../../events/events.api';
import type { EventItem } from '../../../events/events.types';
import { ordersApi } from '../../../orders/orders.api';
import { CURRENCY_SYMBOL } from '../../pos.constants';
import { useMenu, useMenuSections } from '../../pos.hooks';
import { CheckoutPayment } from '../checkout/CheckoutPayment';
import { useBulkEntryStore } from './bulk-entry.store';
import { buildEventOptions, validateBulkSubmission } from './bulk-entry.utils';
import { BulkProductRow } from './BulkProductRow';
import { BulkSuccessBanner } from './BulkSuccessBanner';

const EMPTY_PRODUCTS: MenuProduct[] = [];

export function BulkEntryTab() {
  const { data, isLoading, error, retry } = useMenu();
  const products = data ?? EMPTY_PRODUCTS;

  const {
    selectedEventId,
    quantities,
    discount,
    discountReason,
    notes,
    payments,
    setSelectedEventId,
    setQuantity,
    setDiscount,
    setDiscountReason,
    setNotes,
    setPayments,
    resetDraft,
  } = useBulkEntryStore();

  const [activeEvents, setActiveEvents] = useState<EventItem[]>([]);
  const [search, setSearch] = useState('');
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastSuccess, setLastSuccess] = useState<{ orderNumber: number; total: number } | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    void eventsApi
      .list({ onlyActive: true })
      .then((events) => {
        if (!active) return;
        setActiveEvents(events);
        const currentSelected = useBulkEntryStore.getState().selectedEventId;
        const stillActive = events.some((item) => item.id === currentSelected);
        if (events.length > 0 && !stillActive) {
          setSelectedEventId(events[0].id);
        }
      })
      .catch(() => {
        // Keep bulk entry usable even if events fail to load.
      });

    return () => {
      active = false;
    };
  }, [setSelectedEventId]);

  const eventOptions = useMemo(() => buildEventOptions(activeEvents), [activeEvents]);
  const sections = useMenuSections(products, search);

  const selectedItems = useMemo(
    () =>
      products
        .filter((product) => (quantities[product.id] ?? 0) > 0)
        .map((product) => ({ product, quantity: quantities[product.id] })),
    [products, quantities],
  );

  const totalUnits = selectedItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = selectedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const numericDiscount = Number(discount || 0);
  const safeDiscount =
    Number.isFinite(numericDiscount) && numericDiscount > 0 ? numericDiscount : 0;
  const total = Math.max(0, Math.round((subtotal - safeDiscount) * 100) / 100);
  const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const hasDraft =
    totalUnits > 0 ||
    discount !== '' ||
    discountReason !== '' ||
    notes !== '' ||
    payments.length > 0;

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const validationError = validateBulkSubmission({
      itemCount: selectedItems.length,
      safeDiscount,
      subtotal,
      discountReason,
      total,
      totalPaid,
    });

    if (validationError) {
      setSubmitError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await ordersApi.create({
        items: selectedItems.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
        eventId: selectedEventId || undefined,
        deliveryMethod: 'PICKUP',
        deliveryNotes: notes.trim() || undefined,
        discount: safeDiscount,
        discountReason: safeDiscount > 0 ? discountReason.trim() : undefined,
        scheduledFor: new Date().toISOString(),
        initialStatus: 'DELIVERED',
        isBulkEntry: true,
        initialPayments: payments.map(({ method, amount }) => ({ method, amount })),
      });

      setLastSuccess({ orderNumber: created.orderNumber, total });
      resetDraft();
    } catch (err: unknown) {
      setSubmitError(toApiError(err, 'No se pudo registrar el bloque de ventas.').message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading && !data) {
    return (
      <div className="mt-4 px-4">
        <LoadingState rows={4} />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="mt-4 px-4">
        <ErrorState message={error.message} onRetry={retry} />
      </div>
    );
  }

  return (
    <>
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-5 pb-28 animate-in fade-in slide-in-from-right-2 duration-300"
      >
        <div className="mx-4 mt-2 flex items-start justify-between gap-3 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-4 py-3">
          <div>
            <p className="text-sm font-bold text-on-surface">Registro en bloque (Turno actual)</p>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Tu conteo se guarda automáticamente aunque cambies de pestaña.
            </p>
          </div>

          {hasDraft && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsClearConfirmOpen(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-error/25 bg-error/5 px-2.5 py-1.5 text-xs font-semibold text-error transition-colors hover:bg-error/10 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Limpiar</span>
            </button>
          )}
        </div>

        {eventOptions.length > 0 && (
          <div className="px-4">
            <FilterSelect
              value={selectedEventId}
              onChange={setSelectedEventId}
              options={eventOptions}
              placeholder="Sin evento (venta general)"
              ariaLabel="Seleccionar evento o feria"
              icon={Calendar}
            />
          </div>
        )}

        {lastSuccess && (
          <BulkSuccessBanner
            orderNumber={lastSuccess.orderNumber}
            total={lastSuccess.total}
            onDismiss={() => setLastSuccess(null)}
          />
        )}

        {/* Bloque 1: Productos vendidos */}
        <section className="space-y-3 px-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
              1. Productos vendidos
            </h2>
            {totalUnits > 0 && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                {totalUnits} {totalUnits === 1 ? 'unidad' : 'unidades'}
              </span>
            )}
          </div>

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Buscar producto..."
            ariaLabel="Buscar producto para registro en bloque"
          />

          {sections.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Sin productos"
              description="No hay productos que coincidan con la búsqueda."
            />
          ) : (
            <div className="space-y-4">
              {sections.map((section) => (
                <div key={section.id} className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                    {section.name}
                  </p>
                  <div className="space-y-2">
                    {section.products.map((product) => (
                      <BulkProductRow
                        key={product.id}
                        product={product}
                        quantity={quantities[product.id] ?? 0}
                        disabled={isSubmitting}
                        onChangeQuantity={setQuantity}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Bloque 2 y 3: Descuentos, nota y pagos */}
        {selectedItems.length > 0 && (
          <>
            <section className="space-y-3 border-t border-surface-variant/20 px-4 pt-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                2. Descuentos / Combos y nota
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FormField id="bulk-discount" label="Descuento total">
                  {(aria) => (
                    <input
                      id="bulk-discount"
                      type="number"
                      min={0}
                      max={subtotal}
                      step={500}
                      {...aria}
                      value={discount}
                      disabled={isSubmitting}
                      onChange={(event) => setDiscount(event.target.value)}
                      placeholder="0"
                      className={FORM_CONTROL_CLASS}
                    />
                  )}
                </FormField>

                <div className="sm:col-span-2">
                  <FormField
                    id="bulk-discount-reason"
                    label={safeDiscount > 0 ? 'Motivo / Combos *' : 'Motivo / Combos'}
                  >
                    {(aria) => (
                      <input
                        id="bulk-discount-reason"
                        type="text"
                        maxLength={200}
                        {...aria}
                        value={discountReason}
                        disabled={isSubmitting || safeDiscount <= 0}
                        onChange={(event) => setDiscountReason(event.target.value)}
                        placeholder="Ej: 2 combos galleta + granizado"
                        className={FORM_CONTROL_CLASS}
                      />
                    )}
                  </FormField>
                </div>
              </div>

              <FormField id="bulk-notes" label="Nota del bloque (opcional)">
                {(aria) => (
                  <input
                    id="bulk-notes"
                    type="text"
                    maxLength={500}
                    {...aria}
                    value={notes}
                    disabled={isSubmitting}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Ej: Hora pico 2pm - 4pm en mostrador"
                    className={FORM_CONTROL_CLASS}
                  />
                )}
              </FormField>
            </section>

            <section className="space-y-3 border-t border-surface-variant/20 px-4 pt-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  3. Reparto de pagos
                </h2>
                <span className="text-sm font-black tabular-nums text-on-surface">
                  Total: {CURRENCY_SYMBOL}
                  {formatCatalogPrice(total)}
                </span>
              </div>

              <CheckoutPayment total={total} payments={payments} onChange={setPayments} />
            </section>

            {submitError && (
              <div className="px-4">
                <InlineAlert message={submitError} />
              </div>
            )}

            <div className="px-4">
              <Button
                type="submit"
                className="w-full"
                disabled={isSubmitting || total <= 0}
                isLoading={isSubmitting}
                loadingText="Registrando ventas…"
              >
                Registrar ventas ({CURRENCY_SYMBOL}
                {formatCatalogPrice(total)})
              </Button>
            </div>
          </>
        )}
      </form>

      {isClearConfirmOpen && (
        <ConfirmDialog
          title="Limpiar borrador"
          description="Se borrarán las cantidades, descuentos y pagos acumulados en este registro en bloque."
          confirmLabel="Limpiar borrador"
          variant="danger"
          onConfirm={() => {
            resetDraft();
            setSubmitError(null);
            setIsClearConfirmOpen(false);
          }}
          onClose={() => setIsClearConfirmOpen(false)}
        />
      )}
    </>
  );
}
