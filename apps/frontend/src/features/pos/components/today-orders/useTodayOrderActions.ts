import { useState } from 'react';

import { toApiError } from '../../../../hooks/useRequest';
import { toast } from '../../../../lib/toast.store';
import { ordersApi } from '../../../orders/orders.api';
import type { OrderListItem, PaymentEntry } from '../../../orders/orders.types';
import { formatOrderNumber } from '../../../orders/orders.utils';
import { TODAY_ORDERS_MESSAGES } from './today-orders.constants';

/** The one card action in flight, so the other buttons of that order wait for it. */
export type BusyAction = { orderId: string; kind: 'start' | 'ready' | 'notify' | 'deliver' };

interface CancelTarget {
  id: string;
  orderNumber: number;
}

const T = TODAY_ORDERS_MESSAGES.toasts;

/** Card actions and the cancel / pay dialogs of Pedidos del día. `refresh` reloads the list. */
export function useTodayOrderActions(refresh: () => Promise<unknown>) {
  const [busyAction, setBusyAction] = useState<BusyAction | null>(null);

  const [orderToCancel, setOrderToCancel] = useState<CancelTarget | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const [orderToPay, setOrderToPay] = useState<OrderListItem | null>(null);
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  /** Runs one card action; the backend message is shown as is when it fails. */
  const run = async (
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

  return {
    busyAction,
    cancel: { order: orderToCancel, isCanceling, error: cancelError },
    pay: { order: orderToPay, isSubmitting: isRecordingPayment, error: paymentError },

    deliver: (order: OrderListItem) =>
      run(
        order,
        'deliver',
        () => ordersApi.deliver(order.id),
        T.delivered(formatOrderNumber(order)),
        T.deliverFailed,
      ),

    advance: (order: OrderListItem, to: 'IN_PREPARATION' | 'READY') =>
      run(
        order,
        to === 'READY' ? 'ready' : 'start',
        () => ordersApi.transition(order.id, to),
        to === 'READY' ? T.ready(formatOrderNumber(order)) : T.started(formatOrderNumber(order)),
        T.transitionFailed,
      ),

    notify: (order: OrderListItem) =>
      run(
        order,
        'notify',
        () => ordersApi.notifyCustomer(order.id),
        T.notified(formatOrderNumber(order)),
        T.notifyFailed,
      ),

    openCancel: (target: CancelTarget) => {
      setCancelError(null);
      setOrderToCancel(target);
    },
    closeCancel: () => setOrderToCancel(null),
    confirmCancel: async (reason: string, refundConfirmed: boolean) => {
      if (!orderToCancel) return;
      const { id, orderNumber } = orderToCancel;
      setIsCanceling(true);
      setCancelError(null);
      try {
        await ordersApi.cancel(id, { reason, refundConfirmed });
        await refresh();
        setOrderToCancel(null);
        toast.success(T.cancelled(orderNumber));
      } catch (err: unknown) {
        setCancelError(toApiError(err, T.cancelFailed).message);
      } finally {
        setIsCanceling(false);
      }
    },

    openPay: (order: OrderListItem) => {
      setPaymentError(null);
      setOrderToPay(order);
    },
    closePay: () => setOrderToPay(null),
    confirmPay: async (payments: PaymentEntry[]) => {
      if (!orderToPay) return;
      const paidOrder = orderToPay;
      setIsRecordingPayment(true);
      setPaymentError(null);
      try {
        await ordersApi.recordPayments(paidOrder.id, { payments });
        await refresh();
        setOrderToPay(null);
        toast.success(T.paid(paidOrder.orderNumber));
      } catch (err: unknown) {
        setPaymentError(toApiError(err, T.payFailed).message);
      } finally {
        setIsRecordingPayment(false);
      }
    },
  };
}
