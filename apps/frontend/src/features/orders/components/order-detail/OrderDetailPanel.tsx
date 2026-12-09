import { Layers } from 'lucide-react';

import { SidePanel } from '../../../../components/ui/SidePanel';
import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../../components/ui/states/ErrorState';
import { can, useAuthStore } from '../../../auth/auth.store';
import { ORDER_DETAIL_MESSAGES as M } from '../../orders.constants';
import { useOrderDetail } from '../../orders.hooks';
import type { OrderDetail } from '../../orders.types';
import {
  backdatedEntryAt,
  confirmedPaidOf,
  formatOrderNumber,
  orderBalance,
  orderCustomerLabel,
  orderDetailActions,
} from '../../orders.utils';
import { CancelOrderDialog } from '../CancelOrderDialog';
import { DeliverOrderDialog } from '../DeliverOrderDialog';
import { EditOrderDialog } from '../edit-order/EditOrderDialog';
import { OrderBulkBadge, OrderPaymentBadge, OrderStatusBadge } from '../OrderBadges';
import { RecordPaymentDialog } from '../RecordPaymentDialog';
import { OrderCustomerCard } from './OrderCustomerCard';
import { OrderDetailActionBar } from './OrderDetailActionBar';
import { OrderDetailSkeleton } from './OrderDetailSkeleton';
import { OrderDetailTimeline } from './OrderDetailTimeline';
import { OrderItemsCard } from './OrderItemsCard';
import { OrderPaymentsList } from './OrderPaymentsList';
import { useOrderDetailActions } from './useOrderDetailActions';

interface OrderDetailPanelProps {
  orderId: string;
  onClose: () => void;
  onOrderUpdated?: () => void | Promise<void>;
  /** Let the parent open its own edit dialog instead of the panel's. */
  onEdit?: (order: OrderDetail) => void;
  /** Let the parent open its own cancel dialog instead of the panel's. */
  onCancel?: (order: OrderDetail) => void;
  allowEditDelivered?: boolean;
}

/**
 * Order detail as a panel (side sheet on desktop, between the bars on phones). Edit, cancel, pay
 * and deliver open as dialogs over it; the panel itself never opens another panel.
 */
export function OrderDetailPanel({
  orderId,
  onClose,
  onOrderUpdated,
  onEdit,
  onCancel,
  allowEditDelivered = false,
}: Readonly<OrderDetailPanelProps>) {
  const auth = useAuthStore();
  const { order, isLoading, error, refresh } = useOrderDetail(orderId);
  const dialogs = useOrderDetailActions(order, async () => {
    await Promise.all([refresh(), Promise.resolve(onOrderUpdated?.())]);
  });

  const customerLabel = order ? orderCustomerLabel(order) : '';
  const confirmedPaid = confirmedPaidOf(order?.payments);
  const balance = orderBalance(order?.total, confirmedPaid);
  const actions = order
    ? orderDetailActions(
        order,
        balance,
        {
          viewFinancials: can(auth, 'orders:view_financials'),
          confirmPayments: can(auth, 'payments:confirm'),
          deliver: can(auth, 'orders:deliver'),
          edit: can(auth, 'orders:edit'),
          cancel: can(auth, 'orders:cancel'),
        },
        allowEditDelivered,
      )
    : null;

  const renderBody = () => {
    if (isLoading && !order) return <OrderDetailSkeleton />;
    if (error && !order) {
      return <ErrorState message={error.message} onRetry={() => void refresh()} />;
    }
    if (!order || !actions) return <EmptyState title={M.notFound} />;

    return (
      <div className="flex flex-col gap-5">
        <div className="-mt-1 flex flex-wrap items-center gap-2">
          {order.isBulkEntry && <OrderBulkBadge />}
          <OrderStatusBadge status={order.status} />
          {order.status !== 'CANCELLED' && (
            <OrderPaymentBadge paymentStatus={order.paymentStatus} />
          )}
        </div>

        <OrderDetailActionBar
          actions={actions}
          onPay={() => dialogs.open('pay')}
          onDeliver={() => dialogs.open('deliver')}
          onEdit={() => (onEdit ? onEdit(order) : dialogs.open('edit'))}
          onCancel={() => (onCancel ? onCancel(order) : dialogs.open('cancel'))}
        />

        {order.isBulkEntry && (
          <div className="flex items-start gap-2.5 rounded-xl border border-surface-variant/30 bg-surface-container-low/70 px-3.5 py-2.5 text-xs text-on-surface-variant">
            <Layers
              className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant"
              aria-hidden="true"
            />
            <p>
              <strong className="font-semibold text-on-surface">{M.bulkTitle}</strong>{' '}
              {M.bulkDescription}
            </p>
          </div>
        )}

        <OrderCustomerCard
          order={order}
          customerLabel={customerLabel}
          enteredAt={backdatedEntryAt(order)}
        />
        <OrderItemsCard order={order} confirmedPaid={confirmedPaid} balance={balance} />
        {order.payments && <OrderPaymentsList payments={order.payments} />}
        <OrderDetailTimeline
          statusHistory={order.statusHistory}
          auditLogs={order.auditLogs ?? []}
        />
      </div>
    );
  };

  return (
    <>
      <SidePanel
        title={order ? M.title(formatOrderNumber(order)) : M.fallbackTitle}
        onClose={onClose}
      >
        {renderBody()}
      </SidePanel>

      {order && dialogs.openDialog === 'edit' && (
        <EditOrderDialog
          order={order}
          onClose={dialogs.close}
          onUpdated={() => void Promise.all([refresh(), Promise.resolve(onOrderUpdated?.())])}
        />
      )}

      {order && dialogs.openDialog === 'cancel' && (
        <CancelOrderDialog
          orderNumber={order.orderNumber}
          status={order.status}
          requiresRefundConfirmation={confirmedPaid > 0}
          refundAmount={confirmedPaid}
          isCanceling={dialogs.isBusy}
          error={dialogs.error}
          onClose={dialogs.close}
          onConfirm={(reason, refundConfirmed) => void dialogs.cancel(reason, refundConfirmed)}
        />
      )}

      {order && dialogs.openDialog === 'pay' && (
        <RecordPaymentDialog
          orderNumber={order.orderNumber}
          customerLabel={customerLabel}
          customerPhone={order.customerPhone}
          total={order.total ?? 0}
          paidAmount={confirmedPaid}
          isSubmitting={dialogs.isBusy}
          error={dialogs.error}
          onClose={dialogs.close}
          onConfirm={(payments) => void dialogs.pay(payments)}
        />
      )}

      {order && dialogs.openDialog === 'deliver' && (
        <DeliverOrderDialog
          orderLabel={formatOrderNumber(order)}
          customerLabel={customerLabel}
          isConfirming={dialogs.isBusy}
          error={dialogs.error}
          onConfirm={() => void dialogs.deliver()}
          onClose={dialogs.close}
        />
      )}
    </>
  );
}
