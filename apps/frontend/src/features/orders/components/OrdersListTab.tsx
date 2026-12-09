import { useEffect, useState } from 'react';
import { Banknote, PackageCheck, PackageSearch } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { Pagination } from '../../../components/ui/Pagination';
import { EmptyState } from '../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../../components/ui/states/ListSkeleton';
import { useDebounce } from '../../../hooks/useDebounce';
import { toApiError } from '../../../hooks/useRequest';
import { toast } from '../../../lib/toast.store';
import { can, useAuthStore } from '../../auth/auth.store';
import { ordersApi } from '../orders.api';
import { useOrders } from '../orders.hooks';
import type {
  DeliveryMethod,
  OrderFilters as IOrderFilters,
  OrderListItem,
  OrderStatus,
  PaymentEntry,
} from '../orders.types';
import { formatOrderNumber } from '../orders.utils';
import { OrderCard } from './OrderCard';
import { OrderDetailPanel } from './OrderDetailPanel';
import { OrderFilters, type OrderQuickView } from './OrderFilters';
import { RecordPaymentDialog } from './RecordPaymentDialog';
import { usePanelParam } from '../../../hooks/usePanelParam';
import { ORDER_PANEL_PARAM } from '../orders.constants';

function buildDayDateRange(dateStr: string): { scheduledFrom: string; scheduledTo: string } {
  const [year, month, day] = dateStr.split('-').map(Number);
  const start = new Date(year, month - 1, day, 0, 0, 0, 0);
  const end = new Date(year, month - 1, day, 23, 59, 59, 999);

  return {
    scheduledFrom: start.toISOString(),
    scheduledTo: end.toISOString(),
  };
}

function buildQuickViewFilters(view: OrderQuickView): Partial<IOrderFilters> {
  switch (view) {
    case 'to_collect':
      return {
        status: ['PENDING', 'IN_PREPARATION', 'READY', 'DELIVERED'],
        paymentStatus: ['UNPAID', 'PARTIALLY_PAID'],
        page: 1,
      };
    case 'to_deliver':
      return {
        status: ['PENDING', 'IN_PREPARATION', 'READY'],
        paymentStatus: undefined,
        page: 1,
      };
    case 'paid':
      return {
        status: ['PENDING', 'IN_PREPARATION', 'READY', 'DELIVERED'],
        paymentStatus: ['PAID'],
        page: 1,
      };
    case 'delivered':
      return {
        status: ['DELIVERED'],
        paymentStatus: undefined,
        page: 1,
      };
    case 'all':
      return {
        status: undefined,
        paymentStatus: undefined,
        page: 1,
      };
  }
}

function getCustomerLabel(order: OrderListItem): string {
  if (order.customerName) return order.customerName;
  return order.isBulkEntry ? 'Registro en bloque' : 'Cliente mostrador';
}

function getOrderBalance(order: OrderListItem): number {
  const total = order.total ?? 0;
  const paidAmount = order.paidAmount ?? 0;
  return Math.max(0, Math.round((total - paidAmount) * 100) / 100);
}

export function OrdersListTab() {
  const auth = useAuthStore();
  const canViewFinancials = can(auth, 'orders:view_financials');
  const canConfirmPayments = can(auth, 'payments:confirm');
  const canDeliverOrders = can(auth, 'orders:deliver');

  const { data, isLoading, error, isOffline, filters, updateFilters, refresh } = useOrders();
  const [quickView, setQuickView] = useState<OrderQuickView>('all');
  const [selectedDate, setSelectedDate] = useState('');
  const [searchValue, setSearchValue] = useState(filters.search ?? '');
  const debouncedSearch = useDebounce(searchValue.trim(), 300);

  const [selectedOrderId, setSelectedOrderId] = usePanelParam(ORDER_PANEL_PARAM);

  const [orderToPay, setOrderToPay] = useState<OrderListItem | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [orderToDeliver, setOrderToDeliver] = useState<OrderListItem | null>(null);
  const [isDelivering, setIsDelivering] = useState(false);
  const [deliverError, setDeliverError] = useState<string | null>(null);

  useEffect(() => {
    if (debouncedSearch !== (filters.search ?? '')) {
      updateFilters({ search: debouncedSearch || undefined, page: 1 });
    }
  }, [debouncedSearch, filters.search, updateFilters]);

  const handleQuickViewChange = (next: OrderQuickView) => {
    setQuickView(next);
    updateFilters(buildQuickViewFilters(next));
  };

  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    updateFilters(
      date
        ? { ...buildDayDateRange(date), page: 1 }
        : { scheduledFrom: undefined, scheduledTo: undefined, page: 1 },
    );
  };

  const handleStatusSelect = (status: OrderStatus | undefined) => {
    if (quickView !== 'all') setQuickView('all');
    updateFilters({
      status: status ? [status] : undefined,
      paymentStatus: undefined,
      page: 1,
    });
  };

  const handleDeliveryChange = (deliveryMethod: DeliveryMethod | undefined) => {
    updateFilters({ deliveryMethod, page: 1 });
  };

  const handleClearFilters = () => {
    setQuickView('all');
    setSearchValue('');
    setSelectedDate('');
    updateFilters({
      status: undefined,
      paymentStatus: undefined,
      scheduledFrom: undefined,
      scheduledTo: undefined,
      search: undefined,
      deliveryMethod: undefined,
      page: 1,
    });
  };

  const handleConfirmPayment = async (payments: PaymentEntry[]) => {
    if (!orderToPay) return;
    setIsPaying(true);
    setPaymentError(null);

    try {
      await ordersApi.recordPayments(orderToPay.id, { payments });
      toast.success(`Pago registrado en el pedido ${formatOrderNumber(orderToPay)}.`);
      setOrderToPay(null);
      await refresh();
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
      await refresh();
    } catch (err) {
      setDeliverError(toApiError(err, 'No se pudo marcar el pedido como entregado.').message);
    } finally {
      setIsDelivering(false);
    }
  };

  const renderCardActions = (order: OrderListItem) => {
    const balance = getOrderBalance(order);
    const canPay =
      canConfirmPayments &&
      canViewFinancials &&
      order.status !== 'CANCELLED' &&
      order.paymentStatus !== 'PAID' &&
      balance > 0;
    const canDeliver =
      canDeliverOrders && order.status !== 'DELIVERED' && order.status !== 'CANCELLED';

    if (!canPay && !canDeliver) return undefined;

    return (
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
    );
  };

  const hasActiveFilters = Boolean(
    quickView !== 'all' ||
    selectedDate ||
    filters.status?.length ||
    filters.paymentStatus?.length ||
    searchValue.trim() ||
    filters.deliveryMethod,
  );

  const totalCount = data?.pagination.total ?? data?.data.length ?? 0;
  const countNoun = hasActiveFilters ? 'resultado' : 'pedido';
  const countSuffix = totalCount === 1 ? '' : 's';
  const ordersCountLabel = `${totalCount} ${countNoun}${countSuffix}`;

  return (
    <div className="flex flex-col">
      {isOffline && (
        <output className="mb-4 block rounded-xl border border-amber-200 bg-amber-100 py-2 text-center text-xs font-bold text-amber-900">
          Sin conexión. Mostrando datos guardados.
        </output>
      )}

      <OrderFilters
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        selectedDate={selectedDate}
        onDateChange={handleDateChange}
        filters={filters}
        quickView={quickView}
        onQuickViewChange={handleQuickViewChange}
        onStatusSelect={handleStatusSelect}
        onDeliveryChange={handleDeliveryChange}
        isLoading={isLoading && !isOffline}
      />

      {!error && !isLoading && data && (
        <p className="mb-3 text-xs font-semibold tabular-nums text-on-surface-variant">
          {ordersCountLabel}
        </p>
      )}

      <div className="flex flex-col gap-3">
        {error && !isOffline && (
          <ErrorState message={error.message} onRetry={() => void refresh()} />
        )}

        {!error && isLoading && !data && (
          <ListSkeleton variant="card" rows={4} label="Cargando pedidos" />
        )}

        {!error && !isLoading && data?.data.length === 0 && (
          <EmptyState
            icon={PackageSearch}
            title={
              hasActiveFilters
                ? 'No se encontraron pedidos con los filtros aplicados.'
                : 'Aún no hay pedidos registrados'
            }
            description={
              hasActiveFilters
                ? 'Prueba ajustando la búsqueda, el estado o el tipo de entrega.'
                : 'Los pedidos registrados en caja aparecerán aquí.'
            }
            action={
              hasActiveFilters && (
                <Button size="sm" variant="secondary" onClick={handleClearFilters}>
                  Limpiar filtros
                </Button>
              )
            }
          />
        )}

        {!error && data && data.data.length > 0 && (
          <>
            {data.data.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                showFinancials={canViewFinancials}
                onClick={setSelectedOrderId}
                actions={renderCardActions(order)}
              />
            ))}

            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              onChange={(page) => updateFilters({ page })}
            />
          </>
        )}
      </div>

      {orderToPay && (
        <RecordPaymentDialog
          orderNumber={orderToPay.orderNumber}
          customerLabel={getCustomerLabel(orderToPay)}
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
                {getCustomerLabel(orderToDeliver)}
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
          onOrderUpdated={() => void refresh()}
        />
      )}
    </div>
  );
}
