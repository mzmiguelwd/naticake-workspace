import { useMemo, useState } from 'react';
import {
  BellRing,
  Bike,
  CheckCircle2,
  ChefHat,
  CirclePlay,
  ClipboardList,
  MessageCircleCheck,
  Wallet,
} from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { FilterPills, type FilterPillOption } from '../../../../components/ui/FilterPills';
import { toast } from '../../../../lib/toast.store';
import { SearchInput } from '../../../../components/ui/SearchInput';
import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../../../components/ui/states/ListSkeleton';
import { toApiError } from '../../../../hooks/useRequest';
import { EditOrderDialog } from '../../../orders/components/EditOrderDialog';
import { OrderCard } from '../../../orders/components/OrderCard';
import { OrderDetailPanel } from '../../../orders/components/OrderDetailPanel';
import { ordersApi } from '../../../orders/orders.api';
import { FIRST_PAGE } from '../../../orders/orders.constants';
import { formatOrderNumber } from '../../../orders/orders.utils';
import { useOrders } from '../../../orders/orders.hooks';
import type { OrderDetail, OrderListItem, PaymentEntry } from '../../../orders/orders.types';
import { CancelOrderDialog } from '../../../orders/components/CancelOrderDialog';
import { RecordPaymentDialog } from '../../../orders/components/RecordPaymentDialog';
import {
  calculateOrderBalance,
  filterAndSortTodayOrders,
  getCustomerDisplayLabel,
  getTodayDateRange,
  isOrderFinalStatus,
} from './today-orders.utils';
import { useCan } from '../../../auth/auth.store';
import { usePanelParam } from '../../../../hooks/usePanelParam';
import { ORDER_PANEL_PARAM } from '../../../orders/orders.constants';

type TodayFilterKey = 'ALL' | 'PENDING' | 'UNPAID' | 'UNDELIVERED' | 'COMPLETED';

/** The one action in flight, so the other buttons of that order wait for it. */
type BusyAction = { orderId: string; kind: 'start' | 'ready' | 'notify' | 'deliver' };

const noticeTimeFormat = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  hour: 'numeric',
  minute: '2-digit',
});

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
  const [selectedOrderId, setSelectedOrderId] = usePanelParam(ORDER_PANEL_PARAM);
  const [orderToEdit, setOrderToEdit] = useState<OrderDetail | null>(null);

  const [orderToCancel, setOrderToCancel] = useState<CancelTarget | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const [orderToPay, setOrderToPay] = useState<OrderListItem | null>(null);
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [busyAction, setBusyAction] = useState<BusyAction | null>(null);

  const canViewFinancials = useCan('orders:view_financials');
  const canConfirmPayments = useCan('payments:confirm');
  const canDeliverOrders = useCan('orders:deliver');
  const canAdvanceOrders = useCan('orders:advance_kitchen');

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

  /** Runs one card action; the backend message is shown as is when it fails. */
  const runAction = async (
    order: OrderListItem,
    kind: BusyAction['kind'],
    action: () => Promise<unknown>,
    success: string,
    failure: string,
  ) => {
    setBusyAction({ orderId: order.id, kind });

    try {
      await action();
      await refresh();
      toast.success(success);
    } catch (err: unknown) {
      toast.error(toApiError(err, failure).message);
      void refresh();
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeliverOrder = (order: OrderListItem) =>
    runAction(
      order,
      'deliver',
      () => ordersApi.deliver(order.id),
      `Pedido ${formatOrderNumber(order)} entregado.`,
      'No se pudo marcar el pedido como entregado.',
    );

  const handleAdvanceOrder = (order: OrderListItem, to: 'IN_PREPARATION' | 'READY') =>
    runAction(
      order,
      to === 'READY' ? 'ready' : 'start',
      () => ordersApi.transition(order.id, to),
      to === 'READY'
        ? `Pedido ${formatOrderNumber(order)} listo para entregar.`
        : `Pedido ${formatOrderNumber(order)} en preparación.`,
      'No se pudo actualizar el estado del pedido.',
    );

  const handleNotifyCustomer = (order: OrderListItem) =>
    runAction(
      order,
      'notify',
      () => ordersApi.notifyCustomer(order.id),
      `Le avisamos al cliente del pedido ${formatOrderNumber(order)}.`,
      'No se pudo avisar al cliente.',
    );

  const handleCancelOrder = async (reason: string, refundConfirmed: boolean) => {
    if (!orderToCancel) return;

    const cancelledOrderNumber = orderToCancel.orderNumber;
    setIsCanceling(true);
    setCancelError(null);

    try {
      await ordersApi.cancel(orderToCancel.id, {
        reason,
        refundConfirmed,
      });
      await refresh();
      setOrderToCancel(null);
      toast.success(`Pedido #${cancelledOrderNumber} anulado.`);
    } catch (err: unknown) {
      setCancelError(toApiError(err, 'No se pudo anular el pedido.').message);
    } finally {
      setIsCanceling(false);
    }
  };

  const handleRecordPayments = async (payments: PaymentEntry[]) => {
    if (!orderToPay) return;

    const paidOrder = orderToPay;
    setIsRecordingPayment(true);
    setPaymentError(null);

    try {
      await ordersApi.recordPayments(paidOrder.id, { payments });
      await refresh();
      setOrderToPay(null);
      toast.success(`Pago registrado en el pedido #${paidOrder.orderNumber}.`);
    } catch (err: unknown) {
      setPaymentError(toApiError(err, 'No se pudo registrar el pago.').message);
    } finally {
      setIsRecordingPayment(false);
    }
  };

  const renderOrderActions = (order: OrderListItem) => {
    const balance = calculateOrderBalance(order);
    const canPay =
      canConfirmPayments && canViewFinancials && order.status !== 'CANCELLED' && balance > 0;
    const canDeliver = canDeliverOrders && !isOrderFinalStatus(order.status);
    // Caja runs the kitchen steps too: one button for the next step of the order.
    const canStart = canAdvanceOrders && order.status === 'PENDING';
    const canMarkReady = canAdvanceOrders && order.status === 'IN_PREPARATION';
    const isReadyWhatsApp = order.status === 'READY' && order.source === 'WHATSAPP';
    const canNotify = canDeliverOrders && isReadyWhatsApp && !order.readyNotifiedAt;
    const wasNotified = isReadyWhatsApp && Boolean(order.readyNotifiedAt);

    if (!canPay && !canDeliver && !canStart && !canMarkReady && !canNotify && !wasNotified) {
      return undefined;
    }

    const busy = busyAction?.orderId === order.id ? busyAction.kind : null;
    const isDelivering = busy === 'deliver';
    const isBusy = busyAction !== null;
    const isDelivery = order.deliveryMethod === 'DELIVERY';

    return (
      <>
        {wasNotified && order.readyNotifiedAt && (
          <span className="inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <MessageCircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Cliente avisado · {noticeTimeFormat.format(new Date(order.readyNotifiedAt))}
          </span>
        )}
        {canStart && (
          <Button
            size="sm"
            variant="soft"
            icon={CirclePlay}
            isLoading={busy === 'start'}
            loadingText="Iniciando…"
            disabled={isBusy}
            onClick={() => void handleAdvanceOrder(order, 'IN_PREPARATION')}
          >
            Iniciar preparación
          </Button>
        )}
        {canMarkReady && (
          <Button
            size="sm"
            variant="soft"
            icon={ChefHat}
            isLoading={busy === 'ready'}
            loadingText="Marcando listo…"
            disabled={isBusy}
            onClick={() => void handleAdvanceOrder(order, 'READY')}
          >
            Marcar como listo
          </Button>
        )}
        {canNotify && (
          <Button
            size="sm"
            variant="soft"
            icon={isDelivery ? Bike : BellRing}
            isLoading={busy === 'notify'}
            loadingText="Avisando…"
            disabled={isBusy}
            onClick={() => void handleNotifyCustomer(order)}
          >
            {isDelivery ? 'Avisar que salió' : 'Avisar que está listo'}
          </Button>
        )}
        {canPay && (
          <Button
            size="sm"
            variant="soft"
            icon={Wallet}
            disabled={isBusy}
            onClick={() => handleOpenPay(order)}
          >
            Cobrar
          </Button>
        )}
        {canDeliver && (
          <Button
            size="sm"
            variant="secondary"
            icon={CheckCircle2}
            isLoading={isDelivering}
            loadingText="Entregando…"
            disabled={isBusy}
            onClick={() => void handleDeliverOrder(order)}
          >
            Marcar entregado
          </Button>
        )}
      </>
    );
  };

  const renderOrdersContent = () => {
    if (isLoading && !data) {
      return (
        <div className="mt-4 px-4">
          <ListSkeleton variant="card" rows={4} label="Cargando pedidos del día" />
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
        <OrderDetailPanel
          orderId={selectedOrderId}
          allowEditDelivered
          onOrderUpdated={refresh}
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
          orderNumber={orderToCancel.orderNumber}
          isCanceling={isCanceling}
          error={cancelError}
          onClose={() => setOrderToCancel(null)}
          onConfirm={(reason, refundConfirmed) => void handleCancelOrder(reason, refundConfirmed)}
        />
      )}

      {orderToPay && (
        <RecordPaymentDialog
          orderNumber={orderToPay.orderNumber}
          customerLabel={getCustomerDisplayLabel(orderToPay)}
          customerPhone={orderToPay.customerPhone}
          total={orderToPay.total ?? 0}
          paidAmount={orderToPay.paidAmount ?? 0}
          isSubmitting={isRecordingPayment}
          error={paymentError}
          onClose={() => setOrderToPay(null)}
          onConfirm={(payments) => void handleRecordPayments(payments)}
        />
      )}
    </div>
  );
}
