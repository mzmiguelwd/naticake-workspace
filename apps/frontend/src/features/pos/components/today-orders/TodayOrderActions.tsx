import {
  BellRing,
  Bike,
  CheckCircle2,
  ChefHat,
  CirclePlay,
  MessageCircleCheck,
  Wallet,
} from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { formatBogotaTime } from '../../../../utils/date';
import type { OrderListItem } from '../../../orders/orders.types';
import { TODAY_ORDERS_MESSAGES } from './today-orders.constants';
import type { TodayOrderActions as Actions } from './today-orders.utils';
import type { BusyAction } from './useTodayOrderActions';

const A = TODAY_ORDERS_MESSAGES.actions;

interface TodayOrderActionsProps {
  order: OrderListItem;
  actions: Actions;
  busyAction: BusyAction | null;
  onAdvance: (order: OrderListItem, to: 'IN_PREPARATION' | 'READY') => void;
  onNotify: (order: OrderListItem) => void;
  onPay: (order: OrderListItem) => void;
  onDeliver: (order: OrderListItem) => void;
}

/** The buttons of one card, in the order the work happens. One action at a time. */
export function TodayOrderActions({
  order,
  actions,
  busyAction,
  onAdvance,
  onNotify,
  onPay,
  onDeliver,
}: Readonly<TodayOrderActionsProps>) {
  const busy = busyAction?.orderId === order.id ? busyAction.kind : null;
  const isBusy = busyAction !== null;
  const isDelivery = order.deliveryMethod === 'DELIVERY';

  return (
    <>
      {actions.wasNotified && order.readyNotifiedAt && (
        <span className="inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <MessageCircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {A.notified(formatBogotaTime(order.readyNotifiedAt))}
        </span>
      )}
      {actions.canStart && (
        <Button
          size="sm"
          variant="soft"
          icon={CirclePlay}
          isLoading={busy === 'start'}
          loadingText={A.starting}
          disabled={isBusy}
          onClick={() => onAdvance(order, 'IN_PREPARATION')}
        >
          {A.start}
        </Button>
      )}
      {actions.canMarkReady && (
        <Button
          size="sm"
          variant="soft"
          icon={ChefHat}
          isLoading={busy === 'ready'}
          loadingText={A.markingReady}
          disabled={isBusy}
          onClick={() => onAdvance(order, 'READY')}
        >
          {A.markReady}
        </Button>
      )}
      {actions.canNotify && (
        <Button
          size="sm"
          variant="soft"
          icon={isDelivery ? Bike : BellRing}
          isLoading={busy === 'notify'}
          loadingText={A.notifying}
          disabled={isBusy}
          onClick={() => onNotify(order)}
        >
          {isDelivery ? A.notifyOnTheWay : A.notifyReady}
        </Button>
      )}
      {actions.canPay && (
        <Button
          size="sm"
          variant="soft"
          icon={Wallet}
          disabled={isBusy}
          onClick={() => onPay(order)}
        >
          {A.pay}
        </Button>
      )}
      {actions.canDeliver && (
        <Button
          size="sm"
          variant="secondary"
          icon={CheckCircle2}
          isLoading={busy === 'deliver'}
          loadingText={A.delivering}
          disabled={isBusy}
          onClick={() => onDeliver(order)}
        >
          {A.deliver}
        </Button>
      )}
    </>
  );
}
