import { useEffect, useMemo, useState, type SubmitEvent } from 'react';
import { Calendar, History, Minus, Package, Plus, Sparkles, Trash2, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Button } from '../../../../components/ui/Button';
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog';
import { FilterSelect } from '../../../../components/ui/FilterSelect';
import { FORM_CONTROL_CLASS, FormField } from '../../../../components/ui/FormField';
import { InlineAlert } from '../../../../components/ui/InlineAlert';
import { SearchInput } from '../../../../components/ui/SearchInput';
import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../../../components/ui/states/ListSkeleton';
import { toApiError } from '../../../../hooks/useRequest';
import { toast } from '../../../../lib/toast.store';
import type { MenuProduct } from '../../../catalog/catalog.types';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { useCombos } from '../../../combos/combos.hooks';
import { useEvents } from '../../../events/events.hooks';
import { ordersApi } from '../../../orders/orders.api';
import { CURRENCY_SYMBOL, POS_TAB_PARAM } from '../../pos.constants';
import { useMenu, useMenuSections } from '../../pos.hooks';
import { formatLocalDateTimeInput } from '../../pos.utils';
import { CheckoutPayment } from '../checkout/CheckoutPayment';
import { ManualDiscountsEditor } from '../../../orders/order-form/ManualDiscountsEditor';
import { useBulkEntryStore } from './bulk-entry.store';
import { buildEventOptions, validateBulkSubmission } from './bulk-entry.utils';
import { BulkProductRow } from './BulkProductRow';

const EMPTY_PRODUCTS: MenuProduct[] = [];
const MAX_BACKDATE_DAYS = 365;
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

function validatePastRecordedAt(recordedAt: string): string | null {
  const parsedTime = new Date(recordedAt).getTime();
  const now = Date.now();

  if (!Number.isFinite(parsedTime)) {
    return 'Selecciona una fecha y hora válida para el registro pasado.';
  }
  if (parsedTime > now + 2 * MS_PER_MINUTE) {
    return 'La fecha del registro pasado no puede estar en el futuro.';
  }
  if (parsedTime < now - MAX_BACKDATE_DAYS * MS_PER_DAY) {
    return `No se pueden registrar ventas con más de ${MAX_BACKDATE_DAYS} días.`;
  }
  return null;
}

export function BulkEntryTab() {
  const navigate = useNavigate();
  const { data, isLoading, error, retry } = useMenu();
  const { events: activeEvents } = useEvents(true);
  const { combos: activeCombos } = useCombos(true);
  const products = data ?? EMPTY_PRODUCTS;

  const {
    selectedEventId,
    recordedAt,
    quantities,
    comboQuantities,
    discounts,
    notes,
    payments,
    setSelectedEventId,
    setRecordedAt,
    setQuantity,
    setComboQuantity,
    setDiscounts,
    setNotes,
    setPayments,
    resetDraft,
  } = useBulkEntryStore();

  const [search, setSearch] = useState('');
  const [isUnpaid, setIsUnpaid] = useState(false);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isPastDate = Boolean(recordedAt);

  useEffect(() => {
    if (activeEvents.length === 0) return;
    const currentSelected = useBulkEntryStore.getState().selectedEventId;
    const stillActive = activeEvents.some((item) => item.id === currentSelected);
    if (!stillActive) {
      setSelectedEventId(activeEvents[0].id);
    }
  }, [activeEvents, setSelectedEventId]);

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

  const selectedCombos = useMemo(
    () =>
      activeCombos
        .filter((combo) => (comboQuantities[combo.id] ?? 0) > 0)
        .map((combo) => ({ combo, quantity: comboQuantities[combo.id] })),
    [activeCombos, comboQuantities],
  );

  const combosDiscount = selectedCombos.reduce(
    (sum, { combo, quantity }) => sum + combo.discountAmount * quantity,
    0,
  );
  const remainingSubtotal = Math.max(0, subtotal - combosDiscount);
  const manualDiscountTotal = discounts.reduce((sum, item) => sum + item.amount, 0);

  const safeDiscount = Math.round((combosDiscount + manualDiscountTotal) * 100) / 100;
  const total = Math.max(0, Math.round((subtotal - safeDiscount) * 100) / 100);

  const combosReasonPart = selectedCombos
    .map(({ combo, quantity }) => `${quantity}× ${combo.name}`)
    .join(', ');
  const manualReasonPart = discounts.map((d) => d.reason).join(' · ');
  const effectiveDiscountReason = [combosReasonPart, manualReasonPart]
    .filter(Boolean)
    .join(' · ')
    .slice(0, 200);

  const hasDraft =
    totalUnits > 0 ||
    selectedCombos.length > 0 ||
    recordedAt !== '' ||
    discounts.length > 0 ||
    notes !== '' ||
    payments.length > 0;

  const handleToggleDateMode = (past: boolean) => {
    setSubmitError(null);
    if (past) {
      setRecordedAt(recordedAt || formatLocalDateTimeInput(new Date()));
    } else {
      setRecordedAt('');
    }
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (isPastDate) {
      const dateError = validatePastRecordedAt(recordedAt);
      if (dateError) {
        setSubmitError(dateError);
        return;
      }
    }

    const paidEntries =
      payments.length > 0
        ? payments.map(({ method, amount }) => ({ method, amount }))
        : [{ method: 'UNSPECIFIED' as const, amount: total }];
    const effectivePayments = isUnpaid ? [] : paidEntries;

    const effectiveTotalPaid = isUnpaid
      ? total
      : effectivePayments.reduce((sum, payment) => sum + payment.amount, 0);

    const validationError = validateBulkSubmission({
      itemCount: selectedItems.length,
      safeDiscount,
      subtotal,
      discountReason: effectiveDiscountReason,
      total,
      totalPaid: effectiveTotalPaid,
    });

    if (validationError) {
      setSubmitError(validationError);
      return;
    }

    const effectiveIso = isPastDate ? new Date(recordedAt).toISOString() : new Date().toISOString();

    setIsSubmitting(true);
    try {
      const created = await ordersApi.create({
        items: selectedItems.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
        ...(selectedCombos.length > 0
          ? {
              combos: selectedCombos.map(({ combo, quantity }) => ({
                comboId: combo.id,
                quantity,
              })),
            }
          : {}),
        eventId: selectedEventId || undefined,
        deliveryMethod: 'PICKUP',
        deliveryNotes: notes.trim() || undefined,
        ...(discounts.length > 0 ? { discounts } : {}),
        scheduledFor: effectiveIso,
        ...(isPastDate ? { recordedAt: effectiveIso } : {}),
        initialStatus: 'DELIVERED',
        isBulkEntry: true,
        ...(effectivePayments.length > 0 ? { initialPayments: effectivePayments } : {}),
      });

      resetDraft();
      setIsUnpaid(false);
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      toast.success(`Lote #${created.orderNumber} registrado`, {
        action: {
          label: 'Ver pedidos',
          onClick: () => {
            void navigate(`/pos?${POS_TAB_PARAM}=orders`, { replace: true });
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
          },
        },
      });
    } catch (err: unknown) {
      setSubmitError(toApiError(err, 'No se pudo registrar el bloque de ventas.').message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading && !data) {
    return (
      <div className="mt-4 px-4">
        <ListSkeleton variant="media" rows={5} label="Cargando menú" />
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
        className="flex flex-col gap-5 pb-20 animate-in fade-in slide-in-from-right-2 duration-300"
      >
        <div className="mx-4 mt-2 flex items-start justify-between gap-3 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-4 py-3">
          <div>
            <p className="text-sm font-bold text-on-surface">Registro en bloque</p>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Tu conteo se guarda automáticamente aunque cambies de pestaña.
            </p>
          </div>

          {hasDraft && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsClearConfirmOpen(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-error/25 bg-error/5 px-2.5 py-1.5 text-xs font-semibold text-error transition-colors hover:bg-error/10 active:scale-95 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Limpiar</span>
            </button>
          )}
        </div>

        {/* Fecha de la venta: turno actual o fecha pasada */}
        <div className="space-y-3 px-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-outline-variant/40 bg-surface-container-high/80 p-1">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleToggleDateMode(false)}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all active:scale-[0.98] sm:text-sm ${
                !isPastDate
                  ? 'bg-surface-container-lowest text-primary shadow-sm ring-1 ring-black/5'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Turno actual</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleToggleDateMode(true)}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all active:scale-[0.98] sm:text-sm ${
                isPastDate
                  ? 'bg-surface-container-lowest text-primary shadow-sm ring-1 ring-black/5'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Fecha pasada</span>
            </button>
          </div>

          {isPastDate && (
            <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1">
              <FormField id="bulk-recorded-at" label="Fecha y hora de la venta">
                {(aria) => (
                  <div className="relative">
                    <Calendar
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
                      aria-hidden="true"
                    />
                    <input
                      id="bulk-recorded-at"
                      type="datetime-local"
                      {...aria}
                      required
                      disabled={isSubmitting}
                      max={formatLocalDateTimeInput(new Date())}
                      value={recordedAt}
                      onChange={(e) => setRecordedAt(e.target.value)}
                      className={`${FORM_CONTROL_CLASS} flex h-11 w-full min-w-0 max-w-full appearance-none items-center pl-9 text-base font-semibold tabular-nums`}
                    />
                  </div>
                )}
              </FormField>
              <p className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                <History className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>Se contabilizará en las métricas de esa fecha.</span>
              </p>
            </div>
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

        {/* Section 1: Sold products */}
        <section className="space-y-3 px-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
              1. Productos vendidos
            </h2>
            {totalUnits > 0 && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold tabular-nums text-primary">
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

        {/* Sections 2 & 3: Combos, discounts, notes, and payments */}
        {selectedItems.length > 0 && (
          <>
            <section className="space-y-4 border-t border-surface-variant/20 px-4 pt-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                2. Descuentos, combos y nota
              </h2>

              {activeCombos.length > 0 && (
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant">
                    <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>Combos aplicados en el turno</span>
                  </p>
                  <div className="space-y-2">
                    {activeCombos.map((combo) => {
                      const qty = comboQuantities[combo.id] ?? 0;
                      return (
                        <div
                          key={combo.id}
                          className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                            qty > 0
                              ? 'border-primary/40 bg-primary/5'
                              : 'border-surface-variant/30 bg-surface-container-lowest'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-on-surface">
                              {combo.name}
                            </p>
                            <p className="text-xs font-semibold tabular-nums text-on-surface-variant">
                              -{CURRENCY_SYMBOL}
                              {formatCatalogPrice(combo.discountAmount)} por combo
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isSubmitting || qty <= 0}
                              onClick={() => setComboQuantity(combo.id, Math.max(0, qty - 1))}
                              aria-label={`Quitar un ${combo.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-variant/40 bg-surface text-on-surface transition-colors hover:border-primary/50 active:scale-95 disabled:opacity-40"
                            >
                              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <span className="w-8 text-center text-sm font-bold tabular-nums text-on-surface">
                              {qty}
                            </span>
                            <button
                              type="button"
                              disabled={isSubmitting || qty >= 99}
                              onClick={() => setComboQuantity(combo.id, Math.min(99, qty + 1))}
                              aria-label={`Agregar un ${combo.name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/40 bg-primary/10 text-primary transition-colors hover:bg-primary/20 active:scale-95 disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <ManualDiscountsEditor
                discounts={discounts}
                maxTotalDiscount={remainingSubtotal}
                onChange={setDiscounts}
                disabled={isSubmitting}
              />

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
                    placeholder="Ej. Hora pico 2 p. m. - 4 p. m. en mostrador"
                    className={`${FORM_CONTROL_CLASS} text-base`}
                  />
                )}
              </FormField>
            </section>

            <section className="space-y-3 px-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                3. Reparto de pagos
              </h2>

              <CheckoutPayment
                total={total}
                payments={payments}
                isUnpaid={isUnpaid}
                onChange={setPayments}
                onUnpaidChange={setIsUnpaid}
              />
            </section>

            {submitError && (
              <div className="px-4">
                <InlineAlert message={submitError} />
              </div>
            )}

            <div className="px-4">
              <Button
                type="submit"
                className="h-12 w-full"
                disabled={isSubmitting || total <= 0}
                isLoading={isSubmitting}
                loadingText="Registrando ventas…"
              >
                Registrar ventas · {CURRENCY_SYMBOL}
                {formatCatalogPrice(total)}
              </Button>
            </div>
          </>
        )}
      </form>

      {isClearConfirmOpen && (
        <ConfirmDialog
          title="Limpiar borrador"
          description="Se borrarán las cantidades, combos, descuentos y pagos acumulados en este registro en bloque."
          confirmLabel="Limpiar borrador"
          variant="danger"
          onConfirm={() => {
            resetDraft();
            setIsUnpaid(false);
            setSubmitError(null);
            setIsClearConfirmOpen(false);
          }}
          onClose={() => setIsClearConfirmOpen(false)}
        />
      )}
    </>
  );
}
