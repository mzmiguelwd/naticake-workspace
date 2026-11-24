import { useMemo, useState } from 'react';
import { Ban, ClipboardList, Wallet } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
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
import { RecordPaymentDialog } from './RecordPaymentDialog';
import {
  calculateOrderBalance,
  filterAndSortTodayOrders,
  getCustomerDisplayLabel,
  getTodayDateRange,
  isOrderFinalStatus,
} from './today-orders.utils';

const EMPTY_ORDERS: OrderListItem[] = [];

export function TodayOrdersTab() {
  const [search, setSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderToEdit, setOrderToEdit] = useState<OrderDetail | null>(null);

  const [orderToCancel, setOrderToCancel] = useState<OrderListItem | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const [orderToPay, setOrderToPay] = useState<OrderListItem | null>(null);
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const initialFilters = useMemo(() => ({ ...getTodayDateRange(), page: FIRST_PAGE }), []);

  const { data, isLoading, error, refresh } = useOrders(initialFilters);
  const orders = data?.data ?? EMPTY_ORDERS;

  const visibleOrders = useMemo(() => filterAndSortTodayOrders(orders, search), [orders, search]);

  const handleOpenCancel = (order: OrderListItem) => {
    setCancelError(null);
    setOrderToCancel(order);
  };

  const handleOpenPay = (order: OrderListItem) => {
    setPaymentError(null);
    setOrderToPay(order);
  };

  const handleCancelOrder = async (reason: string) => {
    if (!orderToCancel) return;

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
    } catch (err: unknown) {
      setCancelError(toApiError(err, 'No se pudo cancelar el pedido.').message);
    } finally {
      setIsCanceling(false);
    }
  };

  const handleRecordPayments = async (payments: PaymentEntry[]) => {
    if (!orderToPay) return;

    setIsRecordingPayment(true);
    setPaymentError(null);

    try {
      await ordersApi.recordPayments(orderToPay.id, { payments });
      await refresh();
      setOrderToPay(null);
    } catch (err: unknown) {
      setPaymentError(toApiError(err, 'No se pudo registrar el pago.').message);
    } finally {
      setIsRecordingPayment(false);
    }
  };

  const renderOrderActions = (order: OrderListItem) => {
    const balance = calculateOrderBalance(order);
    const paidAmount = order.paidAmount ?? 0;
    const canPay = order.status !== 'CANCELLED' && balance > 0;
    const isCancellable = !isOrderFinalStatus(order.status);

    if (!canPay && !isCancellable) return undefined;

    return (
      <>
        {canPay && (
          <Button size="sm" variant="soft" icon={Wallet} onClick={() => handleOpenPay(order)}>
            {paidAmount > 0 ? 'Abonar saldo' : 'Cobrar'}
          </Button>
        )}
        {isCancellable && (
          <Button
            size="sm"
            variant="dangerGhost"
            icon={Ban}
            onClick={() => handleOpenCancel(order)}
          >
            Anular pedido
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
      return (
        <div className="mt-4 px-4">
          <EmptyState
            icon={ClipboardList}
            title="No hay pedidos hoy"
            description="Los pedidos registrados en el turno actual aparecerán aquí."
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

      {renderOrdersContent()}

      {selectedOrderId && (
        <OrderDetailDialog
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
          onEdit={(order) => {
            setSelectedOrderId(null);
            setOrderToEdit(order);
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

      <CancelOrderDialog
        isOpen={orderToCancel !== null}
        orderNumber={orderToCancel?.orderNumber ?? 0}
        isCanceling={isCanceling}
        error={cancelError}
        onClose={() => setOrderToCancel(null)}
        onConfirm={(reason) => void handleCancelOrder(reason)}
      />

      {orderToPay && (
        <RecordPaymentDialog
          orderNumber={orderToPay.orderNumber}
          customerLabel={getCustomerDisplayLabel(orderToPay)}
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
