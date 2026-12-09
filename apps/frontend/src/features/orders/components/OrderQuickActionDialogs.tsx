import { formatOrderNumber, orderCustomerLabel } from '../orders.utils';
import { DeliverOrderDialog } from './DeliverOrderDialog';
import { RecordPaymentDialog } from './RecordPaymentDialog';
import type { OrderQuickActions } from './useOrderQuickActions';

/** The collect and deliver dialogs opened from an order card. */
export function OrderQuickActionDialogs({ actions }: Readonly<{ actions: OrderQuickActions }>) {
  const { orderToPay, orderToDeliver } = actions;

  return (
    <>
      {orderToPay && (
        <RecordPaymentDialog
          orderNumber={orderToPay.orderNumber}
          customerLabel={orderCustomerLabel(orderToPay)}
          customerPhone={orderToPay.customerPhone}
          total={orderToPay.total ?? 0}
          paidAmount={orderToPay.paidAmount ?? 0}
          isSubmitting={actions.isBusy}
          error={actions.error}
          onClose={actions.close}
          onConfirm={actions.pay}
        />
      )}

      {orderToDeliver && (
        <DeliverOrderDialog
          orderLabel={formatOrderNumber(orderToDeliver)}
          customerLabel={orderCustomerLabel(orderToDeliver)}
          isConfirming={actions.isBusy}
          error={actions.error}
          onConfirm={actions.deliver}
          onClose={actions.close}
        />
      )}
    </>
  );
}
