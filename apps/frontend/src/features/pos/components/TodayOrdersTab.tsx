import { useMemo, useState } from 'react';
import { ClipboardList, Loader2, Search } from 'lucide-react';
import { toApiError } from '../../../lib/use-request';
import { ordersApi } from '../../orders/orders.api';
import { FIRST_PAGE } from '../../orders/orders.constants';
import { useOrders } from '../../orders/orders.hooks';
import type { OrderListItem } from '../../orders/orders.types';
import { CancelOrderDialog } from './CancelOrderDialog';
import type { PaymentEntry } from './checkout/CheckoutPayment';
import { RecordPaymentDialog } from './RecordPaymentDialog';
import { TodayOrderCard } from './TodayOrderCard';
import {
  filterAndSortTodayOrders,
  getCustomerDisplayLabel,
  getTodayDateRange,
} from './today-orders.utils';

const EMPTY_ORDERS: OrderListItem[] = [];

export function TodayOrdersTab() {
  const [search, setSearch] = useState('');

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
          <TodayOrderCard
            key={order.id}
            order={order}
            onPay={handleOpenPay}
            onCancel={handleOpenCancel}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col pb-24 animate-in fade-in slide-in-from-left-2 duration-300">
      <div className="px-4 py-2">
        <div className="relative flex items-center rounded-2xl border border-surface-variant/30 bg-surface-container-lowest shadow-sm transition-all focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
          <Search className="absolute ml-3.5 h-5 w-5 text-on-surface-variant/70" />
          <input
            className="w-full bg-transparent py-3 pl-11 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none"
            placeholder="Buscar por # de pedido o cliente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {renderOrdersContent()}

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
