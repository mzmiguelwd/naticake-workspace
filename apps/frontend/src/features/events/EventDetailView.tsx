import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, MapPin, ShoppingBag } from 'lucide-react';

import { toApiError } from '../../hooks/useRequest';
import { can, useAuthStore } from '../auth/auth.store';
import { ordersApi } from '../orders/orders.api';
import { useOrders } from '../orders/orders.hooks';
import type { OrderListItem, OrderPaymentStatus, PaymentEntry } from '../orders/orders.types';
import { RecordPaymentDialog } from '../pos/components/today-orders/RecordPaymentDialog';
import { EventOrderCard } from './components/EventOrderCard';
import { eventsApi } from './events.api';
import { formatEventDate } from './events.formatters';
import { formatCurrency } from '../../utils/currency';
import type { EventItem } from './events.types';

type PaymentFilter = 'ALL' | 'PENDING' | 'PAID';

const PAYMENT_FILTER_OPTIONS: {
  value: PaymentFilter;
  label: string;
  statuses?: OrderPaymentStatus[];
}[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'PENDING', label: 'Por cobrar', statuses: ['UNPAID', 'PARTIALLY_PAID'] },
  { value: 'PAID', label: 'Pagados', statuses: ['PAID'] },
];

const EMPTY_ORDERS_MESSAGES: Record<PaymentFilter, string> = {
  ALL: 'Aún no hay pedidos asociados a este evento.',
  PENDING: 'No hay pedidos pendientes por cobrar en este evento.',
  PAID: 'Aún no hay pedidos pagados al 100% en este evento.',
};

export function EventDetailView() {
  const { id = '' } = useParams<{ id: string }>();
  const auth = useAuthStore();
  const canViewFinancials = can(auth, 'orders:view_financials');
  const canConfirmPayments = can(auth, 'payments:confirm');

  const [event, setEvent] = useState<EventItem | null>(null);
  const [eventLoading, setEventLoading] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);

  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('ALL');
  const [orderToPay, setOrderToPay] = useState<OrderListItem | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const {
    data: ordersData,
    isLoading: ordersLoading,
    error: ordersError,
    filters,
    updateFilters,
    refresh: refreshOrders,
  } = useOrders({ eventId: id, page: 1 });

  const loadEvent = useCallback(async () => {
    if (!id) return;
    try {
      setEventLoading(true);
      setEventError(null);
      const detail = await eventsApi.getDetail(id);
      setEvent(detail);
    } catch (err) {
      setEventError(toApiError(err, 'No fue posible cargar el detalle del evento.').message);
    } finally {
      setEventLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const run = async () => {
      await loadEvent();
    };
    void run();
  }, [loadEvent]);

  const handlePaymentFilterChange = (next: PaymentFilter) => {
    setPaymentFilter(next);
    const option = PAYMENT_FILTER_OPTIONS.find((item) => item.value === next);
    updateFilters({ paymentStatus: option?.statuses, page: 1 });
  };

  const handleConfirmPayment = async (payments: PaymentEntry[]) => {
    if (!orderToPay) return;
    setIsPaying(true);
    setPaymentError(null);

    try {
      await ordersApi.recordPayments(orderToPay.id, { payments });
      setOrderToPay(null);
      await Promise.all([loadEvent(), refreshOrders()]);
    } catch (err) {
      setPaymentError(toApiError(err, 'No fue posible registrar el pago.').message);
    } finally {
      setIsPaying(false);
    }
  };

  const orders = ordersData?.data ?? [];
  const pagination = ordersData?.pagination;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <div className="mb-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant transition-colors hover:text-on-surface"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Volver a Eventos y Ferias
        </Link>
      </div>

      {eventLoading && !event && (
        <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-8 text-center text-sm text-on-surface-variant">
          Cargando evento…
        </div>
      )}

      {!eventLoading && eventError && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-2xl border border-error/20 bg-error/10 p-4 text-sm text-error"
        >
          <span>{eventError}</span>
          <button
            type="button"
            onClick={() => void loadEvent()}
            className="rounded-lg border border-error/30 px-3 py-1 font-semibold hover:bg-error/10"
          >
            Reintentar
          </button>
        </div>
      )}

      {event && (
        <div className="space-y-6">
          {/* Event Header */}
          <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-5 shadow-sm">
            <div className="min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="wrap-break-word text-xl font-bold text-on-surface">{event.name}</h1>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                    event.status === 'ACTIVE'
                      ? 'border border-primary/20 bg-primary/10 text-primary'
                      : 'border border-surface-variant/40 bg-surface-variant/20 text-on-surface-variant'
                  }`}
                >
                  {event.status === 'ACTIVE' ? 'Activo' : 'Cerrado'}
                </span>
              </div>

              <div className="flex flex-col gap-1.5 text-xs text-on-surface-variant">
                <div className="flex items-start gap-1.5">
                  <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <div className="flex flex-col">
                    <span>
                      <strong className="font-semibold text-on-surface">Inicio:</strong>{' '}
                      {formatEventDate(event.startsAt)}
                    </span>
                    <span>
                      <strong className="font-semibold text-on-surface">Fin:</strong>{' '}
                      {formatEventDate(event.endsAt)}
                    </span>
                  </div>
                </div>

                {event.location && (
                  <span className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="wrap-break-word">{event.location}</span>
                  </span>
                )}
              </div>

              {event.notes && (
                <p className="wrap-break-word text-xs text-on-surface-variant/80">{event.notes}</p>
              )}
            </div>
          </div>

          {/* Summary Cards */}
          <div
            className={`grid gap-3 ${
              canViewFinancials ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-4 shadow-sm">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                <ShoppingBag className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Pedidos
              </p>
              <p className="mt-1 text-xl font-black tabular-nums text-on-surface">
                {event._count.orders}
              </p>
            </div>

            {canViewFinancials && (
              <>
                <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Total vendido
                  </p>
                  <p className="mt-1 text-xl font-black tabular-nums text-on-surface">
                    {formatCurrency(event.totalSales)}
                  </p>
                </div>

                <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Recaudado
                  </p>
                  <p className="mt-1 text-xl font-black tabular-nums text-emerald-700">
                    {formatCurrency(event.totalPaid)}
                  </p>
                </div>

                <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Por cobrar
                  </p>
                  <p
                    className={`mt-1 text-xl font-black tabular-nums ${
                      event.pendingBalance > 0 ? 'text-amber-700' : 'text-on-surface-variant'
                    }`}
                  >
                    {formatCurrency(event.pendingBalance)}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Orders Section */}
          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-bold text-on-surface">Pedidos del evento</h2>

              <div
                className="flex items-center gap-1.5"
                role="tablist"
                aria-label="Filtrar pedidos por estado de pago"
              >
                {PAYMENT_FILTER_OPTIONS.map((option) => {
                  const isSelected = paymentFilter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => handlePaymentFilterChange(option.value)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                        isSelected
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'border border-surface-variant/40 bg-surface-container-lowest text-on-surface-variant hover:bg-surface-variant/20'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {ordersLoading && (
              <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-8 text-center text-sm text-on-surface-variant">
                Cargando pedidos…
              </div>
            )}

            {!ordersLoading && ordersError && (
              <div
                role="alert"
                className="flex items-center justify-between rounded-2xl border border-error/20 bg-error/10 p-4 text-sm text-error"
              >
                <span>{ordersError.message}</span>
                <button
                  type="button"
                  onClick={() => void refreshOrders()}
                  className="rounded-lg border border-error/30 px-3 py-1 font-semibold hover:bg-error/10"
                >
                  Reintentar
                </button>
              </div>
            )}

            {!ordersLoading && !ordersError && orders.length === 0 && (
              <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-8 text-center text-sm text-on-surface-variant">
                {EMPTY_ORDERS_MESSAGES[paymentFilter]}
              </div>
            )}

            {!ordersLoading && !ordersError && orders.length > 0 && (
              <div className="space-y-3">
                {orders.map((order) => (
                  <EventOrderCard
                    key={order.id}
                    order={order}
                    canViewFinancials={canViewFinancials}
                    canConfirmPayments={canConfirmPayments}
                    onRecordPayment={(item) => {
                      setPaymentError(null);
                      setOrderToPay(item);
                    }}
                  />
                ))}
              </div>
            )}

            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs text-on-surface-variant">
                <span>
                  Página {pagination.page} de {pagination.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => updateFilters({ page: (filters.page ?? 1) - 1 })}
                    className="rounded-xl border border-surface-variant/40 px-3 py-1.5 font-semibold text-on-surface transition-colors hover:bg-surface-variant/20 disabled:opacity-40"
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => updateFilters({ page: (filters.page ?? 1) + 1 })}
                    className="rounded-xl border border-surface-variant/40 px-3 py-1.5 font-semibold text-on-surface transition-colors hover:bg-surface-variant/20 disabled:opacity-40"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {orderToPay && (
        <RecordPaymentDialog
          orderNumber={orderToPay.orderNumber}
          customerLabel={orderToPay.customerName ?? orderToPay.customerPhone ?? 'Cliente mostrador'}
          total={orderToPay.total ?? 0}
          paidAmount={orderToPay.paidAmount ?? 0}
          isSubmitting={isPaying}
          error={paymentError}
          onClose={() => {
            setOrderToPay(null);
            setPaymentError(null);
          }}
          onConfirm={(payments) => void handleConfirmPayment(payments)}
        />
      )}
    </div>
  );
}
