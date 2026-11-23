import { useEffect, useState } from 'react';
import { Clock, ShoppingBag } from 'lucide-react';
import { ORDER_STATUS_LABELS } from '../orders.constants';
import type { OrderListItem, OrderStatus } from '../orders.types';

const READY_NOTIFICATION_DELAY_MS = 5 * 60 * 1000;
const DELAY_CHECK_INTERVAL_MS = 60_000;

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'bg-amber-100 text-amber-800 border-amber-200',
  PARTIALLY_PAID: 'bg-blue-100 text-blue-800 border-blue-200',
  PAID: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  IN_PREPARATION: 'bg-orange-100 text-orange-800 border-orange-200',
  READY: 'bg-teal-100 text-teal-800 border-teal-200',
  DELIVERED: 'bg-surface-variant/20 text-on-surface-variant border-surface-variant/40',
  CANCELLED: 'bg-error/10 text-error border-error/20',
};

interface OrderCardProps {
  order: OrderListItem;
  onClick: (id: string) => void;
}

function isReadyNotificationDelayed(
  order: Pick<OrderListItem, 'status' | 'readyNotifiedAt' | 'readyAt'>,
): boolean {
  if (order.status !== 'READY' || order.readyNotifiedAt || !order.readyAt) {
    return false;
  }

  return Date.now() - new Date(order.readyAt).getTime() > READY_NOTIFICATION_DELAY_MS;
}

export function OrderCard({ order, onClick }: Readonly<OrderCardProps>) {
  const needsDelayWatch =
    order.status === 'READY' && !order.readyNotifiedAt && Boolean(order.readyAt);
  const [isDelayed, setIsDelayed] = useState(() => isReadyNotificationDelayed(order));

  useEffect(() => {
    if (!needsDelayWatch) return;

    const checkDelay = () => setIsDelayed(isReadyNotificationDelayed(order));
    const intervalId = setInterval(checkDelay, DELAY_CHECK_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [needsDelayWatch, order]);

  const showDelayedBadge = needsDelayWatch && isDelayed;

  const scheduledTime = new Date(order.scheduledFor).toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <button
      type="button"
      onClick={() => onClick(order.id)}
      className="flex w-full cursor-pointer flex-col gap-3 rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 text-left shadow-sm transition-all hover:shadow active:scale-[0.98]"
    >
      <header className="flex w-full items-start justify-between">
        <div className="min-w-0 pr-2">
          <h3 className="truncate font-display text-lg font-bold text-on-surface">
            #{order.orderNumber}
          </h3>
          <div className="mt-0.5 flex flex-col">
            {order.customerName && (
              <span className="truncate text-sm font-medium text-on-surface-variant">
                {order.customerName}
              </span>
            )}
            <span
              className={
                order.customerName
                  ? 'mt-0.5 truncate text-xs text-on-surface-variant/70'
                  : 'truncate text-sm font-medium text-on-surface-variant'
              }
            >
              {order.customerPhone}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${STATUS_COLORS[order.status]}`}
          >
            {ORDER_STATUS_LABELS[order.status]}
          </span>
          {showDelayedBadge && (
            <span className="animate-pulse rounded-full border border-error/20 bg-error/10 px-2 py-0.5 text-[10px] font-bold text-error">
              Sin notificar
            </span>
          )}
        </div>
      </header>

      <div className="mt-1 flex w-full items-center justify-between border-t border-surface-variant/20 pt-3 text-sm text-on-surface-variant">
        <span className="flex items-center gap-1.5 font-medium">
          <Clock className="h-4 w-4 text-on-surface-variant/70" />
          {scheduledTime} <span className="opacity-50">•</span>{' '}
          {order.deliveryMethod === 'PICKUP' ? 'Recoge' : 'Envío'}
        </span>

        {order.total !== undefined && (
          <span className="flex items-center gap-1 font-bold text-primary">
            <ShoppingBag className="h-3.5 w-3.5 opacity-70" />${order.total.toLocaleString('es-CO')}
          </span>
        )}
      </div>
    </button>
  );
}
