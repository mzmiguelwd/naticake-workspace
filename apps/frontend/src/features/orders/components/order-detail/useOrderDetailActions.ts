import { useState } from 'react';

import { toApiError } from '../../../../hooks/useRequest';
import { toast } from '../../../../lib/toast.store';
import { ordersApi } from '../../orders.api';
import { ORDER_ACTION_MESSAGES, ORDER_DETAIL_MESSAGES } from '../../orders.constants';
import type { OrderDetail, PaymentEntry } from '../../orders.types';
import { formatOrderNumber } from '../../orders.utils';

type DialogKey = 'edit' | 'cancel' | 'pay' | 'deliver';

/** Which dialog is open over the panel, its busy and error state, and the API calls. */
export function useOrderDetailActions(order: OrderDetail | null, onSynced: () => Promise<void>) {
  const [openDialog, setOpenDialog] = useState<DialogKey | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = (dialog: DialogKey) => {
    setError(null);
    setOpenDialog(dialog);
  };

  const close = () => {
    if (isBusy) return;
    setOpenDialog(null);
    setError(null);
  };

  const run = async (call: () => Promise<unknown>, success: string, failure: string) => {
    setIsBusy(true);
    setError(null);
    try {
      await call();
      setOpenDialog(null);
      await onSynced();
      toast.success(success);
    } catch (err) {
      setError(toApiError(err, failure).message);
    } finally {
      setIsBusy(false);
    }
  };

  const number = order ? formatOrderNumber(order) : '';

  return {
    openDialog,
    isBusy,
    error,
    open,
    close,
    deliver: () =>
      order &&
      run(
        () => ordersApi.deliver(order.id),
        ORDER_ACTION_MESSAGES.delivered(number),
        ORDER_ACTION_MESSAGES.deliverFailed,
      ),
    pay: (payments: PaymentEntry[]) =>
      order &&
      run(
        () => ordersApi.recordPayments(order.id, { payments }),
        ORDER_ACTION_MESSAGES.paymentRecorded(number),
        ORDER_ACTION_MESSAGES.paymentFailed,
      ),
    cancel: (reason: string, refundConfirmed: boolean) =>
      order &&
      run(
        () => ordersApi.cancel(order.id, { reason, refundConfirmed }),
        ORDER_DETAIL_MESSAGES.cancelled(number),
        ORDER_DETAIL_MESSAGES.cancelFailed,
      ),
  };
}
