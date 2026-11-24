import { useMemo, useState } from 'react';
import { Ban, ClipboardList, Loader2, Wallet } from 'lucide-react';

import { SearchInput } from '../../../../components/ui/SearchInput';
import { toApiError } from '../../../../hooks/useRequest';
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
import { EditOrderDialog } from '../../../orders/components/EditOrderDialog';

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

  const { data, isLoading, refresh } = useOrders(initialFilters);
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
    } catch (error: unknown) {
      const apiError = toApiError(error, 'No se pudo cancelar el pedido.');
      setCancelError(apiError.message);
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
    } catch (error: unknown) {
      const apiError = toApiError(error, 'No se pudo registrar el pago.');
      setPaymentError(apiError.message);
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
          <button
            type="button"
            onClick={() => handleOpenPay(order)}
            className="flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition-all hover:bg-primary/20 active:scale-95"
          >
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            {paidAmount > 0 ? 'Abonar saldo' : 'Cobrar'}
          </button>
        )}
        {isCancellable && (
          <button
            type="button"
            onClick={() => handleOpenCancel(order)}
            className="flex items-center gap-1.5 rounded-lg border border-transparent px-3 py-1.5 text-xs font-bold text-error transition-all hover:border-error/20 hover:bg-error/10 active:scale-95"
          >
            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
            Anular pedido
          </button>
        )}
      </>
    );
  };

  const renderOrdersContent = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      );
    }

    if (visibleOrders.length === 0) {
      return (
        <div className="mx-4 mt-4 flex flex-col items-center gap-3 rounded-2xl border border-surface-variant/30 bg-surface-container-lowest px-6 py-12 text-center">
          <ClipboardList className="h-10 w-10 text-on-surface-variant/40" />
          <div>
            <p className="font-bold text-on-surface">No hay pedidos hoy</p>
            <p className="mt-1 text-xs text-on-surface-variant">
              Los pedidos registrados en el turno actual aparecerán aquí.
            </p>
          </div>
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
        onConfirm={handleCancelOrder}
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
          onConfirm={handleRecordPayments}
        />
      )}
    </div>
  );
}
