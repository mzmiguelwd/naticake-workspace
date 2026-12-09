import { useState } from 'react';

import { toApiError } from '../../../hooks/useRequest';
import { toast } from '../../../lib/toast.store';
import { ordersApi } from '../orders.api';
import { ORDER_ACTION_MESSAGES as M } from '../orders.constants';
import type { OrderListItem, PaymentEntry } from '../orders.types';
import { formatOrderNumber } from '../orders.utils';

type QuickAction = { kind: 'pay' | 'deliver'; order: OrderListItem };

/** Collect or deliver straight from an order card: the open dialog, its state and the API call. */
export function useOrderQuickActions(onDone: () => Promise<void> | void) {
  const [current, setCurrent] = useState<QuickAction | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = (kind: QuickAction['kind'], order: OrderListItem) => {
    setError(null);
    setCurrent({ kind, order });
  };

  const run = async (call: () => Promise<unknown>, success: string, failure: string) => {
    setIsBusy(true);
    setError(null);
    try {
      await call();
      toast.success(success);
      setCurrent(null);
      await onDone();
    } catch (err) {
      setError(toApiError(err, failure).message);
    } finally {
      setIsBusy(false);
    }
  };

  return {
    orderToPay: current?.kind === 'pay' ? current.order : null,
    orderToDeliver: current?.kind === 'deliver' ? current.order : null,
    isBusy,
    error,
    openPay: (order: OrderListItem) => open('pay', order),
    openDeliver: (order: OrderListItem) => open('deliver', order),
    close: () => {
      if (isBusy) return;
      setCurrent(null);
      setError(null);
    },
    pay: (payments: PaymentEntry[]) => {
      const order = current?.order;
      if (!order) return;
      void run(
        () => ordersApi.recordPayments(order.id, { payments }),
        M.paymentRecorded(formatOrderNumber(order)),
        M.paymentFailed,
      );
    },
    deliver: () => {
      const order = current?.order;
      if (!order) return;
      void run(
        () => ordersApi.deliver(order.id),
        M.delivered(formatOrderNumber(order)),
        M.deliverFailed,
      );
    },
  };
}

export type OrderQuickActions = ReturnType<typeof useOrderQuickActions>;
