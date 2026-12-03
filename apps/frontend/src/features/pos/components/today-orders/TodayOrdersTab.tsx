import { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Wallet } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { FilterPills, type FilterPillOption } from '../../../../components/ui/FilterPills';
import { toast } from '../../../../lib/toast.store';
import { SearchInput } from '../../../../components/ui/SearchInput';
import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../../components/ui/states/ErrorState';
import { LoadingState } from '../../../../components/ui/states/LoadingState';
import { toApiError } from '../../../../hooks/useRequest';
import { EditOrderDialog } from '../../../orders/components/EditOrderDialog';
import { OrderCard } from '../../../orders/components/OrderCard';
import { OrderDetailDialog } from '../../../orders/components/OrderDetailDialog';
import { ordersApi } from '../../../orders/orders.api';
import { FIRST_PAGE } from '../../../orders/orders.constants';
import { useOrders } from '../../../orders/orders.hooks';
import type { OrderDetail, OrderListItem, PaymentEntry } from '../../../orders/orders.types';
import { CancelOrderDialog } from './CancelOrderDialog';
import { RecordPaymentDialog } from '../../../orders/components/RecordPaymentDialog';
import {
  calculateOrderBalance,
  filterAndSortTodayOrders,
  getCustomerDisplayLabel,
  getTodayDateRange,
  isOrderFinalStatus,
} from './today-orders.utils';

type TodayFilterKey = 'ALL' | 'PENDING' | 'UNPAID' | 'UNDELIVERED' | 'COMPLETED';

interface CancelTarget {
  id: string;
  orderNumber: number;
}

const EMPTY_ORDERS: OrderListItem[] = [];

const FILTER_LABELS: readonly { value: TodayFilterKey; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'UNPAID', label: 'Por cobrar' },
  { value: 'UNDELIVERED', label: 'Por entregar' },
  { value: 'COMPLETED', label: 'Completados' },
];

function matchesTodayFilter(order: OrderListItem, filter: TodayFilterKey): boolean {
  if (filter === 'ALL') return true;

  const isCancelled = order.status === 'CANCELLED';
  const isDelivered = order.status === 'DELIVERED';
  const hasBalance = calculateOrderBalance(order) > 0;

  if (filter === 'UNPAID') return !isCancelled && hasBalance;
  if (filter === 'UNDELIVERED') return !isCancelled && !isDelivered;
  if (filter === 'PENDING') return !isCancelled && (!isDelivered || hasBalance);

  return isDelivered && !hasBalance;
}

function buildFilterOptions(orders: OrderListItem[]): FilterPillOption<TodayFilterKey>[] {
  const counts: Record<TodayFilterKey, number> = {
    ALL: orders.length,
    PENDING: 0,
    UNPAID: 0,
    UNDELIVERED: 0,
    COMPLETED: 0,
  };

  for (const order of orders) {
    if (matchesTodayFilter(order, 'PENDING')) counts.PENDING += 1;
    if (matchesTodayFilter(order, 'UNPAID')) counts.UNPAID += 1;
    if (matchesTodayFilter(order, 'UNDELIVERED')) counts.UNDELIVERED += 1;
    if (matchesTodayFilter(order, 'COMPLETED')) counts.COMPLETED += 1;
  }

  return FILTER_LABELS.map(({ value, label }) => ({
    value,
    label: `${label} (${counts[value]})`,
  }));
}

export function TodayOrdersTab() {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<TodayFilterKey>('ALL');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderToEdit, setOrderToEdit] = useState<OrderDetail | null>(null);

  const [orderToCancel, setOrderToCancel] = useState<CancelTarget | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const [orderToPay, setOrderToPay] = useState<OrderListItem | null>(null);
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [deliveringOrderId, setDeliveringOrderId] = useState<string | null>(null);

  const initialFilters = useMemo(() => ({ ...getTodayDateRange(), page: FIRST_PAGE }), []);

  const { data, isLoading, error, refresh } = useOrders(initialFilters);
  const orders = data?.data ?? EMPTY_ORDERS;

  const filterOptions = useMemo(() => buildFilterOptions(orders), [orders]);

  const visibleOrders = useMemo(() => {
    const searched = filterAndSortTodayOrders(orders, search);
    return searched.filter((order) => matchesTodayFilter(order, activeFilter));
  }, [orders, search, activeFilter]);

  const handleOpenPay = (order: OrderListItem) => {
    setPaymentError(null);
    setOrderToPay(order);
  };

  const handleDeliverOrder = async (order: OrderListItem) => {
    setDeliveringOrderId(order.id);

    try {
      await ordersApi.deliver(order.id);
      await refresh();
      toast.success(`Pedido #${order.orderNumber} marcado como entregado.`);
    } catch (err: unknown) {
      toast.error(toApiError(err, 'No se pudo marcar el pedido como entregado.').message);
    } finally {
      setDeliveringOrderId(null);
    }
  };

  const handleCancelOrder = async (reason: string) => {
    if (!orderToCancel) return;

    const cancelledOrderNumber = orderToCancel.orderNumber;
    setIsCanceling(true);
    setCancelError(null);

    try {
      // Cashiers handle physical/external refunds at the counter when cancelling paid orders.
      await ordersApi.cancel(orderToCancel.id, {
        reason,
        refundConfirmed: true,
      });
      await refresh();
      setOrderToCancel(null);
      toast.success(`Pedido #${cancelledOrderNumber} anulado.`);
    } catch (err: unknown) {
      setCancelError(toApiError(err, 'No se pudo cancelar el pedido.').message);
    } finally {
      setIsCanceling(false);
    }
  };

  const handleRecordPayments = async (payments: PaymentEntry[], markAsDelivered: boolean) => {
    if (!orderToPay) return;

    const paidOrder = orderToPay;
    setIsRecordingPayment(true);
    setPaymentError(null);

    try {
      await ordersApi.recordPayments(paidOrder.id, { payments });
    } catch (err: unknown) {
      setPaymentError(toApiError(err, 'No se pudo registrar el pago.').message);
      setIsRecordingPayment(false);
      return;
    }

    let deliveryFailed = false;
    if (markAsDelivered) {
      try {
        await ordersApi.deliver(paidOrder.id);
      } catch {
        deliveryFailed = true;
      }
    }

    try {
      await refresh();
      setOrderToPay(null);

      if (deliveryFailed) {
        toast.warning(
          `Pago registrado en el pedido #${paidOrder.orderNumber}, pero no se pudo marcar como entregado.`,
        );
      } else if (markAsDelivered) {
        toast.success(`Pago registrado y pedido #${paidOrder.orderNumber} entregado.`);
      } else {
        toast.success(`Pago registrado en el pedido #${paidOrder.orderNumber}.`);
      }
    } finally {
      setIsRecordingPayment(false);
    }
  };

  const renderOrderActions = (order: OrderListItem) => {
    const balance = calculateOrderBalance(order);
    const paidAmount = order.paidAmount ?? 0;
    const canPay = order.status !== 'CANCELLED' && balance > 0;
    const canDeliver = !isOrderFinalStatus(order.status);

    if (!canPay && !canDeliver) return undefined;

    const isDelivering = deliveringOrderId === order.id;

    return (
      <>
        {canPay && (
          <Button
            size="sm"
            variant="soft"
            icon={Wallet}
            disabled={isDelivering}
            onClick={() => handleOpenPay(order)}
          >
            {paidAmount > 0 ? 'Abonar saldo' : 'Cobrar'}
          </Button>
        )}
        {canDeliver && (
          <Button
            size="sm"
            variant={canPay ? 'secondary' : 'soft'}
            icon={CheckCircle2}
            isLoading={isDelivering}
            loadingText="Entregando…"
            disabled={deliveringOrderId !== null}
            onClick={() => void handleDeliverOrder(order)}
          >
            Entregar
          </Button>
        )}
      </>
    );
  };

  const renderOrdersContent = () => {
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
          <ErrorState message={error.message} onRetry={() => void refresh()} />
        </div>
      );
    }

    if (visibleOrders.length === 0) {
      const hasNoOrdersToday = orders.length === 0;

      return (
        <div className="mt-4 px-4">
          <EmptyState
            icon={ClipboardList}
            title={hasNoOrdersToday ? 'No hay pedidos hoy' : 'Sin resultados'}
            description={
              hasNoOrdersToday
                ? 'Los pedidos registrados en el turno actual aparecerán aquí.'
                : 'Prueba cambiando el filtro o limpiando la búsqueda.'
            }
          />
        </div>
      );
    }

    return (
      <div className="mt-4 space-y-3 px-4">
        {visibleOrders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            onClick={setSelectedOrderId}
            actions={renderOrderActions(order)}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col pb-24 animate-in fade-in slide-in-from-left-2 duration-300">
      <div className="px-4 py-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por # de pedido o cliente..."
          ariaLabel="Buscar pedidos de hoy"
        />
      </div>

      <FilterPills
        value={activeFilter}
        onChange={setActiveFilter}
        options={filterOptions}
        ariaLabel="Filtrar pedidos de hoy"
        className="px-4 pt-1"
      />

      {renderOrdersContent()}

      {selectedOrderId && (
        <OrderDetailDialog
          orderId={selectedOrderId}
          allowEditDelivered
          onClose={() => setSelectedOrderId(null)}
          onEdit={(order) => {
            setSelectedOrderId(null);
            setOrderToEdit(order);
          }}
          onCancel={(order) => {
            setSelectedOrderId(null);
            setCancelError(null);
            setOrderToCancel({ id: order.id, orderNumber: order.orderNumber });
          }}
        />
      )}

      {orderToEdit && (
        <EditOrderDialog
          order={orderToEdit}
          onClose={() => setOrderToEdit(null)}
          onUpdated={refresh}
        />
      )}

      {orderToCancel && (
        <CancelOrderDialog
          isOpen
          orderNumber={orderToCancel.orderNumber}
          isCanceling={isCanceling}
          error={cancelError}
          onClose={() => setOrderToCancel(null)}
          onConfirm={(reason) => void handleCancelOrder(reason)}
        />
      )}

      {orderToPay && (
        <RecordPaymentDialog
          orderNumber={orderToPay.orderNumber}
          customerLabel={getCustomerDisplayLabel(orderToPay)}
          total={orderToPay.total ?? 0}
          paidAmount={orderToPay.paidAmount ?? 0}
          canDeliver={!isOrderFinalStatus(orderToPay.status)}
          isSubmitting={isRecordingPayment}
          error={paymentError}
          onClose={() => setOrderToPay(null)}
          onConfirm={(payments, markAsDelivered) =>
            void handleRecordPayments(payments, markAsDelivered)
          }
        />
      )}
    </div>
  );
}
