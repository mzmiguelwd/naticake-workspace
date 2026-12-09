import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  MapPin,
  Maximize2,
  PackageCheck,
  ShoppingBag,
} from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FilterPills } from '../../components/ui/FilterPills';
import { ImagePreviewDialog } from '../../components/ui/ImagePreviewDialog';
import { InlineAlert } from '../../components/ui/InlineAlert';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../components/ui/states/ListSkeleton';
import { toApiError } from '../../hooks/useRequest';
import { toast } from '../../lib/toast.store';
import { formatCurrency } from '../../utils/currency';
import { can, useAuthStore } from '../auth/auth.store';
import { OrderCard } from '../orders/components/OrderCard';
import { OrderDetailPanel } from '../orders/components/order-detail/OrderDetailPanel';
import { ordersApi } from '../orders/orders.api';
import { useOrders } from '../orders/orders.hooks';
import type {
  OrderListItem,
  OrderPaymentStatus,
  OrderStatus,
  PaymentEntry,
} from '../orders/orders.types';
import { formatOrderNumber } from '../orders/orders.utils';
import { RecordPaymentDialog } from '../orders/components/RecordPaymentDialog';
import { eventsApi } from './events.api';
import type { EventItem } from './events.types';
import { formatEventDate } from './events.utils';
import { usePanelParam } from '../../hooks/usePanelParam';
import { ORDER_PANEL_PARAM } from '../orders/orders.constants';

type EventOrderFilter = 'ALL' | 'TO_COLLECT' | 'TO_DELIVER' | 'PAID' | 'DELIVERED';

const ORDER_FILTER_OPTIONS: {
  value: EventOrderFilter;
  label: string;
  statuses?: OrderStatus[];
  paymentStatuses?: OrderPaymentStatus[];
}[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'TO_COLLECT', label: 'Por cobrar', paymentStatuses: ['UNPAID', 'PARTIALLY_PAID'] },
  { value: 'TO_DELIVER', label: 'Por entregar', statuses: ['PENDING', 'IN_PREPARATION', 'READY'] },
  { value: 'PAID', label: 'Pagados', paymentStatuses: ['PAID'] },
  { value: 'DELIVERED', label: 'Entregados', statuses: ['DELIVERED'] },
];

const EMPTY_ORDERS_MESSAGES: Record<EventOrderFilter, string> = {
  ALL: 'Aún no hay pedidos asociados a este evento.',
  TO_COLLECT: 'No hay pedidos pendientes por cobrar en este evento.',
  TO_DELIVER: 'No hay pedidos pendientes por entregar en este evento.',
  PAID: 'Aún no hay pedidos pagados al 100% en este evento.',
  DELIVERED: 'Aún no hay pedidos entregados en este evento.',
};

export function EventDetailView() {
  const { id = '' } = useParams<{ id: string }>();
  const auth = useAuthStore();
  const canViewFinancials = can(auth, 'orders:view_financials');
  const canConfirmPayments = can(auth, 'payments:confirm');
  const canDeliverOrders = can(auth, 'orders:deliver');

  const [event, setEvent] = useState<EventItem | null>(null);
  const [eventLoading, setEventLoading] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);
  const [isImageOpen, setIsImageOpen] = useState(false);

  const [orderFilter, setOrderFilter] = useState<EventOrderFilter>('ALL');
  const [orderToPay, setOrderToPay] = useState<OrderListItem | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [orderToDeliver, setOrderToDeliver] = useState<OrderListItem | null>(null);
  const [isDelivering, setIsDelivering] = useState(false);
  const [deliverError, setDeliverError] = useState<string | null>(null);

  const [selectedOrderId, setSelectedOrderId] = usePanelParam(ORDER_PANEL_PARAM);

  const {
    data: ordersData,
    isLoading: ordersLoading,
    error: ordersError,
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
    if (!id) return;

    let active = true;
    void eventsApi
      .getDetail(id)
      .then((detail) => {
        if (!active) return;
        setEvent(detail);
        setEventError(null);
      })
      .catch((err) => {
        if (!active) return;
        setEventError(toApiError(err, 'No fue posible cargar el detalle del evento.').message);
      })
      .finally(() => {
        if (active) setEventLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleOrderFilterChange = (next: EventOrderFilter) => {
    setOrderFilter(next);
    const option = ORDER_FILTER_OPTIONS.find((item) => item.value === next);
    updateFilters({
      status: option?.statuses,
      paymentStatus: option?.paymentStatuses,
      page: 1,
    });
  };

  const handleConfirmPayment = async (payments: PaymentEntry[]) => {
    if (!orderToPay) return;
    setIsPaying(true);
    setPaymentError(null);

    try {
      await ordersApi.recordPayments(orderToPay.id, { payments });
      toast.success('Pago registrado correctamente.');
      setOrderToPay(null);
      await Promise.all([loadEvent(), refreshOrders()]);
    } catch (err) {
      setPaymentError(toApiError(err, 'No fue posible registrar el pago.').message);
    } finally {
      setIsPaying(false);
    }
  };

  const handleConfirmDeliver = async () => {
    if (!orderToDeliver) return;
    setIsDelivering(true);
    setDeliverError(null);

    try {
      await ordersApi.deliver(orderToDeliver.id);
      toast.success(`Pedido ${formatOrderNumber(orderToDeliver)} marcado como entregado.`);
      setOrderToDeliver(null);
      await Promise.all([loadEvent(), refreshOrders()]);
    } catch (err) {
      setDeliverError(toApiError(err, 'No se pudo marcar el pedido como entregado.').message);
    } finally {
      setIsDelivering(false);
    }
  };

  const orders = ordersData?.data ?? [];
  const pagination = ordersData?.pagination;
  const totalOrdersCount = pagination?.total ?? orders.length;

  let ordersCountLabel = `${totalOrdersCount} pedido${totalOrdersCount === 1 ? '' : 's'}`;
  if (orderFilter !== 'ALL') {
    ordersCountLabel = `${totalOrdersCount} resultado${totalOrdersCount === 1 ? '' : 's'}`;
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <div className="mb-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Volver a eventos y ferias
        </Link>
      </div>

      {eventLoading && !event && (
        <ListSkeleton variant="section" rows={2} label="Cargando evento" />
      )}

      {!eventLoading && eventError && !event && (
        <ErrorState message={eventError} onRetry={() => void loadEvent()} />
      )}

      {event && (
        <div className="space-y-6">
          {/* Event Header */}
          <div className="overflow-hidden rounded-2xl border border-surface-variant/25 bg-surface-container-lowest shadow-sm">
            {event.imageUrl && (
              <button
                type="button"
                onClick={() => setIsImageOpen(true)}
                aria-label={`Ver foto completa de ${event.name}`}
                className="group relative block aspect-21/9 max-h-64 w-full cursor-zoom-in overflow-hidden border-b border-surface-variant/20 bg-surface-variant/20 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
              >
                <img
                  src={event.imageUrl}
                  alt={`Stand de ${event.name}`}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-surface/85 px-2.5 py-1 text-[11px] font-semibold text-on-surface shadow-sm backdrop-blur-sm transition-colors group-hover:bg-surface"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>Ver foto</span>
                </span>
              </button>
            )}

            <div className="min-w-0 space-y-2.5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="wrap-break-word text-xl font-bold text-on-surface">{event.name}</h1>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                    event.status === 'ACTIVE'
                      ? 'border border-tertiary/20 bg-tertiary/10 text-tertiary'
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
            <div className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 shadow-sm">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Pedidos
              </p>
              <p className="mt-1 text-xl font-black tabular-nums text-on-surface">
                {event._count.orders}
              </p>
            </div>

            {canViewFinancials && (
              <>
                <div className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Total vendido
                  </p>
                  <p className="mt-1 text-xl font-black tabular-nums text-on-surface">
                    {formatCurrency(event.totalSales)}
                  </p>
                </div>

                <div className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Recaudado
                  </p>
                  <p className="mt-1 text-xl font-black tabular-nums text-on-surface">
                    {formatCurrency(event.totalPaid)}
                  </p>
                </div>

                <div className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Por cobrar
                  </p>
                  <p
                    className={`mt-1 text-xl font-black tabular-nums ${
                      event.pendingBalance > 0 ? 'text-primary' : 'text-on-surface-variant'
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

              <FilterPills
                options={ORDER_FILTER_OPTIONS}
                value={orderFilter}
                onChange={handleOrderFilterChange}
                ariaLabel="Filtrar pedidos del evento"
              />
            </div>

            {!ordersLoading && !ordersError && (
              <p className="text-xs font-semibold tabular-nums text-on-surface-variant">
                {ordersCountLabel}
              </p>
            )}

            {ordersLoading && <ListSkeleton variant="card" rows={3} label="Cargando pedidos" />}

            {!ordersLoading && ordersError && (
              <InlineAlert message={ordersError.message} onRetry={() => void refreshOrders()} />
            )}

            {!ordersLoading && !ordersError && orders.length === 0 && (
              <EmptyState
                icon={ShoppingBag}
                title={EMPTY_ORDERS_MESSAGES[orderFilter]}
                description={
                  orderFilter === 'ALL'
                    ? 'Cuando registres ventas en caja asociadas a este evento, aparecerán aquí.'
                    : 'Prueba cambiando el filtro para ver el resto de pedidos del evento.'
                }
                action={
                  orderFilter !== 'ALL' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleOrderFilterChange('ALL')}
                    >
                      Ver todos
                    </Button>
                  )
                }
              />
            )}

            {!ordersLoading && !ordersError && orders.length > 0 && (
              <div className="space-y-3">
                {orders.map((order) => {
                  const paidAmount = order.paidAmount ?? 0;
                  const balance = Math.max(
                    0,
                    Math.round(((order.total ?? 0) - paidAmount) * 100) / 100,
                  );
                  const canPay =
                    canConfirmPayments &&
                    canViewFinancials &&
                    order.status !== 'CANCELLED' &&
                    order.paymentStatus !== 'PAID' &&
                    balance > 0;
                  const canDeliver =
                    canDeliverOrders &&
                    order.status !== 'DELIVERED' &&
                    order.status !== 'CANCELLED';

                  return (
                    <OrderCard
                      key={order.id}
                      order={order}
                      onClick={setSelectedOrderId}
                      showFinancials={canViewFinancials}
                      timestampLabel={formatEventDate(order.createdAt)}
                      actions={
                        canPay || canDeliver ? (
                          <>
                            {canDeliver && (
                              <Button
                                size="sm"
                                variant="soft"
                                icon={PackageCheck}
                                onClick={() => {
                                  setDeliverError(null);
                                  setOrderToDeliver(order);
                                }}
                              >
                                Entregar
                              </Button>
                            )}
                            {canPay && (
                              <Button
                                size="sm"
                                variant="primary"
                                icon={Banknote}
                                onClick={() => {
                                  setPaymentError(null);
                                  setOrderToPay(order);
                                }}
                              >
                                Cobrar
                              </Button>
                            )}
                          </>
                        ) : undefined
                      }
                    />
                  );
                })}
              </div>
            )}

            {pagination && (
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onChange={(page) => updateFilters({ page })}
              />
            )}
          </div>
        </div>
      )}

      {isImageOpen && event?.imageUrl && (
        <ImagePreviewDialog
          src={event.imageUrl}
          alt={`Stand de ${event.name}`}
          title={event.name}
          onClose={() => setIsImageOpen(false)}
        />
      )}

      {orderToPay && (
        <RecordPaymentDialog
          orderNumber={orderToPay.orderNumber}
          customerLabel={
            orderToPay.customerName ??
            (orderToPay.isBulkEntry ? 'Registro en bloque' : 'Cliente mostrador')
          }
          customerPhone={orderToPay.customerPhone}
          total={orderToPay.total ?? 0}
          paidAmount={orderToPay.paidAmount ?? 0}
          isSubmitting={isPaying}
          error={paymentError}
          onClose={() => {
            if (!isPaying) {
              setOrderToPay(null);
              setPaymentError(null);
            }
          }}
          onConfirm={(payments) => void handleConfirmPayment(payments)}
        />
      )}

      {orderToDeliver && (
        <ConfirmDialog
          title="Confirmar entrega"
          description={
            <>
              ¿Confirmas que el pedido{' '}
              <strong className="font-bold text-on-surface">
                {formatOrderNumber(orderToDeliver)}
              </strong>{' '}
              de{' '}
              <strong className="font-bold text-on-surface">
                {orderToDeliver.customerName ??
                  (orderToDeliver.isBulkEntry ? 'Registro en bloque' : 'Cliente mostrador')}
              </strong>{' '}
              ya fue entregado?
            </>
          }
          confirmLabel="Marcar como entregado"
          variant="primary"
          isConfirming={isDelivering}
          error={deliverError}
          onConfirm={() => void handleConfirmDeliver()}
          onClose={() => {
            if (!isDelivering) {
              setOrderToDeliver(null);
              setDeliverError(null);
            }
          }}
        />
      )}

      {selectedOrderId && (
        <OrderDetailPanel
          orderId={selectedOrderId}
          allowEditDelivered
          onClose={() => setSelectedOrderId(null)}
          onOrderUpdated={() => Promise.all([loadEvent(), refreshOrders()]).then(() => undefined)}
        />
      )}
    </div>
  );
}
