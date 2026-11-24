import { useEffect, useState, type ReactNode } from 'react';
import { Clock, Phone, User } from 'lucide-react';

import { formatCurrency } from '../../../utils/currency';
import type { OrderListItem } from '../orders.types';
import { OrderPaymentBadge, OrderStatusBadge } from './OrderBadges';
import { formatOrderNumber } from '../orders.utils';

const READY_NOTIFICATION_DELAY_MS = 5 * 60 * 1000;
const DELAY_CHECK_INTERVAL_MS = 60_000;

interface OrderCardProps {
  order: OrderListItem;
  onClick: (id: string) => void;
  /** Optional contextual actions rendered in the card footer (e.g., record payment, deliver). */
  actions?: ReactNode;
}

function isReadyNotificationDelayed(
  order: Pick<OrderListItem, 'status' | 'readyNotifiedAt' | 'readyAt'>,
): boolean {
  if (order.status !== 'READY' || order.readyNotifiedAt || !order.readyAt) {
    return false;
  }

  return Date.now() - new Date(order.readyAt).getTime() > READY_NOTIFICATION_DELAY_MS;
}

export function OrderCard({ order, onClick, actions }: Readonly<OrderCardProps>) {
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

  const hasFinancials = order.total !== undefined;
  const total = order.total ?? 0;
  const paidAmount = order.paidAmount ?? 0;
  const balance = Math.max(0, Math.round((total - paidAmount) * 100) / 100);

  return (
    <article className="flex w-full flex-col rounded-2xl border border-surface-variant/25 bg-surface-container-lowest shadow-sm transition-shadow hover:shadow">
      <button
        type="button"
        onClick={() => onClick(order.id)}
        className="flex w-full cursor-pointer flex-col gap-3 p-4 text-left transition-transform active:scale-[0.99]"
      >
        <header className="flex w-full items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-display text-lg font-bold text-on-surface">
              {formatOrderNumber(order)}
            </h3>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-on-surface-variant">
              <span className="inline-flex items-center gap-1 font-medium">
                <User className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                {order.customerName ?? 'Cliente mostrador'}
              </span>
              {order.customerPhone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
                  {order.customerPhone}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            <OrderStatusBadge status={order.status} />
            {order.status !== 'CANCELLED' && (
              <OrderPaymentBadge paymentStatus={order.paymentStatus} />
            )}
            {showDelayedBadge && (
              <span className="animate-pulse rounded-full border border-error/20 bg-error/10 px-2 py-0.5 text-[10px] font-bold text-error">
                Sin notificar
              </span>
            )}
          </div>
        </header>

        {order.items.length > 0 && (
          <p className="line-clamp-2 text-xs text-on-surface-variant">
            {order.items.map((item) => `${item.quantity}× ${item.name}`).join(' · ')}
          </p>
        )}

        <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-surface-variant/20 pt-3 text-xs text-on-surface-variant">
          <span className="flex items-center gap-1.5 font-medium">
            <Clock className="h-3.5 w-3.5 text-on-surface-variant/70" aria-hidden="true" />
            {scheduledTime} <span className="opacity-50">•</span>{' '}
            {order.deliveryMethod === 'PICKUP' ? 'Recoge' : 'Envío'}
          </span>

          {hasFinancials && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                Total:{' '}
                <strong className="font-bold text-on-surface">{formatCurrency(total)}</strong>
              </span>
              {order.paidAmount !== undefined && (
                <span>
                  Abonado:{' '}
                  <strong className="font-bold text-emerald-700">
                    {formatCurrency(paidAmount)}
                  </strong>
                </span>
              )}
              {order.status !== 'CANCELLED' && balance > 0 && (
                <span>
                  Saldo:{' '}
                  <strong className="font-bold text-amber-700">{formatCurrency(balance)}</strong>
                </span>
              )}
            </div>
          )}
        </div>
      </button>

      {actions && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-surface-variant/20 px-4 py-3">
          {actions}
        </div>
      )}
    </article>
  );
}
