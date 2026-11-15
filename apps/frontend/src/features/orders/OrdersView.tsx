import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { LoadingState } from '../../components/ui/states/LoadingState';
import { useCan } from '../auth/auth.store';
import { getOrderDetail, getOrders } from './orders.api';
import { shouldShowNoNotificationIndicator } from './orders.view-utils';
import type {
  DeliveryMethod,
  OrderDetail,
  OrderStatus,
  OrdersFilters,
  OrdersPage,
} from './orders.types';

const ALL_STATUSES: Array<{ value: OrderStatus; label: string }> = [
  { value: 'PENDING_PAYMENT', label: 'Pendiente de pago' },
  { value: 'PAID', label: 'Pagado' },
  { value: 'IN_PREPARATION', label: 'En preparación' },
  { value: 'READY', label: 'Listo' },
  { value: 'DELIVERED', label: 'Entregado' },
  { value: 'CANCELLED', label: 'Cancelado' },
];

const KITCHEN_STATUSES = ALL_STATUSES.filter(({ value }) =>
  ['PAID', 'IN_PREPARATION', 'READY'].includes(value),
);

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Pendiente de pago',
  PAID: 'Pagado',
  IN_PREPARATION: 'En preparación',
  READY: 'Listo',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

const STATUS_CLASSES: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'bg-secondary/10 text-secondary',
  PAID: 'bg-primary/10 text-primary',
  IN_PREPARATION: 'bg-primary/10 text-primary',
  READY: 'bg-tertiary/10 text-tertiary',
  DELIVERED: 'bg-surface-variant/40 text-on-surface-variant',
  CANCELLED: 'bg-error/10 text-error',
};

const moneyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Bogota',
});

function toIsoDate(value: string, endOfDay: boolean): string | undefined {
  if (!value) return undefined;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (endOfDay) {
    date.setUTCDate(date.getUTCDate() + 1);
    date.setUTCHours(4, 59, 59, 999);
  } else {
    date.setUTCHours(5, 0, 0, 0);
  }
  return date.toISOString();
}

function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

function OrderListSkeleton() {
  return (
    <div className="overflow-x-auto rounded-2xl border border-surface-variant/20 bg-surface-container-lowest">
      <table className="w-full min-w-[720px]">
        <thead>
          <tr className="border-b border-surface-variant/20 text-left text-xs text-on-surface-variant">
            {['Pedido', 'Cliente', 'Estado', 'Modalidad', 'Programado', 'Total'].map((label) => (
              <th key={label} className="px-4 py-3 font-semibold">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="status" aria-label="Cargando pedidos">
          {Array.from({ length: 10 }, (_, index) => (
            <tr key={index} className="animate-pulse border-b border-surface-variant/10">
              {Array.from({ length: 6 }, (_cell, cellIndex) => (
                <td key={cellIndex} className="px-4 py-4">
                  <div className="h-4 rounded bg-surface-variant/40" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <span className="sr-only">Cargando pedidos…</span>
    </div>
  );
}

interface OrderDetailPanelProps {
  order: OrderDetail;
  onBack: () => void;
  now: number;
}

function OrderDetailPanel({ order, onBack, now }: Readonly<OrderDetailPanelProps>) {
  return (
    <div className="flex flex-col gap-4 px-4 pb-24">
      <button
        type="button"
        onClick={onBack}
        className="flex w-fit items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-primary hover:bg-primary/5"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a pedidos
      </button>

      <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-on-surface">
              Pedido #{order.orderNumber}
            </h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              {order.customer.name ?? 'Cliente'} · +{order.customer.phone}
            </p>
          </div>
          <span
            className={`rounded-lg px-2.5 py-1 text-xs font-bold ${STATUS_CLASSES[order.status]}`}
          >
            {STATUS_LABELS[order.status]}
          </span>
          {shouldShowNoNotificationIndicator(order, now) && (
            <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
              No notificado
            </span>
          )}
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold text-on-surface-variant">Programado</dt>
            <dd className="mt-1 font-medium text-on-surface">{formatDate(order.scheduledFor)}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-on-surface-variant">Modalidad</dt>
            <dd className="mt-1 font-medium text-on-surface">
              {order.deliveryMethod === 'PICKUP' ? 'Retiro en tienda' : 'Domicilio'}
            </dd>
          </div>
          {order.deliveryAddress && (
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-on-surface-variant">Dirección</dt>
              <dd className="mt-1 font-medium text-on-surface">{order.deliveryAddress}</dd>
            </div>
          )}
          {order.deliveryNotes && (
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-on-surface-variant">Notas de entrega</dt>
              <dd className="mt-1 font-medium text-on-surface">{order.deliveryNotes}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4">
        <h2 className="text-base font-bold text-on-surface">Productos</h2>
        <div className="mt-3 divide-y divide-surface-variant/20">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-semibold text-on-surface">
                  {item.quantity} × {item.productName}
                </p>
                {typeof item.unitPrice === 'number' && (
                  <p className="mt-1 text-xs text-on-surface-variant">
                    {moneyFormatter.format(item.unitPrice)} por unidad
                  </p>
                )}
              </div>
              {typeof item.lineTotal === 'number' && (
                <span className="text-sm font-semibold text-on-surface">
                  {moneyFormatter.format(item.lineTotal)}
                </span>
              )}
            </div>
          ))}
        </div>
        {typeof order.subtotal === 'number' && (
          <dl className="mt-2 border-t border-surface-variant/20 pt-3 text-sm">
            <div className="flex justify-between py-1">
              <dt className="text-on-surface-variant">Subtotal</dt>
              <dd>{moneyFormatter.format(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between py-1">
              <dt className="text-on-surface-variant">Domicilio</dt>
              <dd>{moneyFormatter.format(order.deliveryFee ?? 0)}</dd>
            </div>
            <div className="flex justify-between pt-2 font-bold">
              <dt>Total</dt>
              <dd>{moneyFormatter.format(order.total ?? 0)}</dd>
            </div>
          </dl>
        )}
      </section>

      {order.payments && (
        <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4">
          <h2 className="text-base font-bold text-on-surface">Pagos</h2>
          {order.payments.length === 0 ? (
            <p className="mt-3 text-sm text-on-surface-variant">No hay pagos registrados.</p>
          ) : (
            <div className="mt-3 divide-y divide-surface-variant/20">
              {order.payments.map((payment) => (
                <div key={payment.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-on-surface">
                      {payment.method} · {payment.status}
                    </p>
                    <p className="mt-1 text-xs text-on-surface-variant">
                      {formatDate(payment.createdAt)}
                      {payment.confirmedBy ? ` · ${payment.confirmedBy.name}` : ''}
                    </p>
                    {payment.reference && (
                      <p className="mt-1 text-xs text-on-surface-variant">
                        Referencia: {payment.reference}
                      </p>
                    )}
                  </div>
                  <span className="font-bold text-on-surface">
                    {moneyFormatter.format(payment.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4">
        <h2 className="text-base font-bold text-on-surface">Historial de estados</h2>
        {order.statusHistory.length === 0 ? (
          <p className="mt-3 text-sm text-on-surface-variant">No hay transiciones registradas.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {order.statusHistory.map((change) => (
              <li key={change.id} className="border-l-2 border-primary/30 pl-3">
                <p className="text-sm font-semibold text-on-surface">
                  {change.fromStatus ? `${STATUS_LABELS[change.fromStatus]} → ` : ''}
                  {STATUS_LABELS[change.toStatus]}
                </p>
                <p className="mt-1 text-xs text-on-surface-variant">
                  {formatDate(change.createdAt)} · {change.changedBy?.name ?? 'Sistema'}
                </p>
                {change.reason && (
                  <p className="mt-1 text-xs text-on-surface-variant">{change.reason}</p>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

export function OrdersView() {
  const canViewFinancials = useCan('orders:view_financials');
  const [orders, setOrders] = useState<OrdersPage | null>(null);
  const [page, setPage] = useState(1);
  const [statuses, setStatuses] = useState<OrderStatus[]>([]);
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod | ''>('');
  const [scheduledFrom, setScheduledFrom] = useState('');
  const [scheduledTo, setScheduledTo] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailReloadKey, setDetailReloadKey] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const availableStatuses = canViewFinancials ? ALL_STATUSES : KITCHEN_STATUSES;
  const filters = useMemo<OrdersFilters>(
    () => ({
      page,
      ...(statuses.length > 0 && { status: statuses }),
      ...(deliveryMethod && { deliveryMethod }),
      ...(toIsoDate(scheduledFrom, false) && {
        scheduledFrom: toIsoDate(scheduledFrom, false),
      }),
      ...(toIsoDate(scheduledTo, true) && { scheduledTo: toIsoDate(scheduledTo, true) }),
      ...(debouncedSearch && { search: debouncedSearch }),
    }),
    [page, statuses, deliveryMethod, scheduledFrom, scheduledTo, debouncedSearch],
  );

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function loadOrders() {
      setLoading(true);
      setError(null);
      try {
        const result = await getOrders(filters, controller.signal);
        if (!cancelled) setOrders(result);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'No pudimos cargar los pedidos.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadOrders();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [filters, reloadKey]);

  useEffect(() => {
    if (!selectedOrderId) return;
    const orderId = selectedOrderId;

    const controller = new AbortController();
    let cancelled = false;

    async function loadOrderDetail() {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const result = await getOrderDetail(orderId, controller.signal);
        if (!cancelled) setSelectedOrder(result);
      } catch (err) {
        if (!cancelled) {
          setDetailError(err instanceof Error ? err.message : 'No pudimos cargar el pedido.');
        }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    }

    void loadOrderDetail();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [selectedOrderId, detailReloadKey]);

  const clearFilters = () => {
    setStatuses([]);
    setDeliveryMethod('');
    setScheduledFrom('');
    setScheduledTo('');
    setSearch('');
    setDebouncedSearch('');
    setPage(1);
  };

  const toggleStatus = (status: OrderStatus) => {
    setStatuses((current) =>
      current.includes(status) ? current.filter((value) => value !== status) : [...current, status],
    );
    setPage(1);
  };

  const hasFilters =
    statuses.length > 0 ||
    deliveryMethod !== '' ||
    scheduledFrom !== '' ||
    scheduledTo !== '' ||
    search !== '';

  if (selectedOrderId) {
    return (
      <div className="min-h-full bg-surface pt-4">
        {detailLoading && !selectedOrder && <LoadingState rows={4} />}
        {!detailLoading && detailError && (
          <div className="px-4">
            <ErrorState
              message={detailError}
              onRetry={() => setDetailReloadKey((current) => current + 1)}
            />
          </div>
        )}
        {selectedOrder && (
          <OrderDetailPanel
            order={selectedOrder}
            onBack={() => {
              setSelectedOrderId(null);
              setSelectedOrder(null);
              setDetailError(null);
            }}
            now={now}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-full w-full flex-col gap-4 bg-surface px-4 pb-24 pt-4">
      <div>
        <h1 className="font-display text-xl font-bold text-on-surface">Pedidos</h1>
        <p className="mt-1 text-xs font-medium text-on-surface-variant">
          {orders?.total ?? 0} pedidos
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-3">
        <div className="flex items-center gap-2 rounded-xl border border-surface-variant/30 px-3">
          <Search className="h-4 w-4 shrink-0 text-on-surface-variant" />
          <label htmlFor="orders-search" className="sr-only">
            Buscar por número de pedido o teléfono
          </label>
          <input
            id="orders-search"
            type="search"
            inputMode="numeric"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por número o teléfono…"
            className="min-w-0 flex-1 bg-transparent py-3 text-sm text-on-surface outline-none placeholder:text-on-surface-variant/70"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpiar búsqueda"
              className="rounded-full p-1 text-on-surface-variant hover:bg-surface-variant/30"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-semibold text-on-surface-variant">Estado</legend>
          <div className="flex flex-wrap gap-2">
            {availableStatuses.map(({ value, label }) => {
              const active = statuses.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleStatus(value)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-surface-variant/30 text-on-surface-variant hover:bg-surface-variant/20'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="orders-delivery"
              className="mb-1 block text-xs font-semibold text-on-surface-variant"
            >
              Modalidad
            </label>
            <select
              id="orders-delivery"
              value={deliveryMethod}
              onChange={(event) => {
                const value = event.target.value;
                setDeliveryMethod(value === 'PICKUP' || value === 'DELIVERY' ? value : '');
                setPage(1);
              }}
              className="w-full rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3 py-2.5 text-sm"
            >
              <option value="">Todas</option>
              <option value="PICKUP">Retiro en tienda</option>
              <option value="DELIVERY">Domicilio</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="orders-date-from"
              className="mb-1 block text-xs font-semibold text-on-surface-variant"
            >
              Programado desde
            </label>
            <input
              id="orders-date-from"
              type="date"
              value={scheduledFrom}
              onChange={(event) => {
                setScheduledFrom(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="orders-date-to"
              className="mb-1 block text-xs font-semibold text-on-surface-variant"
            >
              Programado hasta
            </label>
            <input
              id="orders-date-to"
              type="date"
              value={scheduledTo}
              onChange={(event) => {
                setScheduledTo(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="w-fit text-xs font-bold text-primary hover:underline"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {error && orders && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <span>No se pudo actualizar. Mostrando los datos anteriores.</span>
          <button
            type="button"
            onClick={() => setReloadKey((current) => current + 1)}
            className="font-bold underline"
          >
            Reintentar
          </button>
        </div>
      )}

      {loading && !orders && <OrderListSkeleton />}
      {loading && orders && (
        <p role="status" className="text-xs text-on-surface-variant">
          Actualizando pedidos…
        </p>
      )}
      {!loading && error && !orders && (
        <ErrorState message={error} onRetry={() => setReloadKey((current) => current + 1)} />
      )}
      {!loading && !error && orders?.items.length === 0 && (
        <EmptyState
          title="No hay pedidos con estos filtros"
          action={
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary"
            >
              Limpiar filtros
            </button>
          }
        />
      )}

      {orders && orders.items.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-surface-variant/20 bg-surface-container-lowest">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr className="border-b border-surface-variant/20 text-left text-xs text-on-surface-variant">
                <th scope="col" className="px-4 py-3 font-semibold">
                  Pedido
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Cliente
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Estado
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Modalidad
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Programado
                </th>
                {canViewFinancials && (
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Total
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-variant/10">
              {orders.items.map((order) => (
                <tr key={order.id} className="text-sm hover:bg-surface-variant/10">
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrder(null);
                        setSelectedOrderId(order.id);
                      }}
                      className="font-bold text-primary hover:underline"
                    >
                      #{order.orderNumber}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-on-surface">
                      {order.customer.name ?? 'Cliente'}
                    </p>
                    <p className="text-xs text-on-surface-variant">+{order.customer.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`whitespace-nowrap rounded-lg px-2 py-1 text-xs font-bold ${STATUS_CLASSES[order.status]}`}
                      >
                        {STATUS_LABELS[order.status]}
                      </span>
                      {shouldShowNoNotificationIndicator(order, now) && (
                        <span className="whitespace-nowrap rounded-lg bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900">
                          No notificado
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-on-surface-variant">
                    {order.deliveryMethod === 'PICKUP' ? 'Retiro' : 'Domicilio'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-on-surface-variant">
                    {formatDate(order.scheduledFor)}
                  </td>
                  {canViewFinancials && (
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                      {typeof order.total === 'number' ? moneyFormatter.format(order.total) : '—'}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {orders && orders.totalPages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((current) => current - 1)}
            className="flex items-center gap-1 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3 py-2 text-sm font-semibold disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </button>
          <span className="text-xs font-medium text-on-surface-variant">
            Página {orders.page} de {orders.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= orders.totalPages || loading}
            onClick={() => setPage((current) => current + 1)}
            className="flex items-center gap-1 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3 py-2 text-sm font-semibold disabled:opacity-40"
          >
            Siguiente
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
