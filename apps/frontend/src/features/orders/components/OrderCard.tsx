import { useEffect, useState } from 'react';
import { Clock, ShoppingBag } from 'lucide-react';
import type { OrderListItem, OrderStatus } from '../orders.types';

interface OrderCardProps {
  order: OrderListItem;
  onClick: (id: string) => void;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Pendiente pago',
  PAID: 'Pagado',
  IN_PREPARATION: 'En preparación',
  READY: 'Listo',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'bg-surface-variant/30 text-on-surface-variant',
  PAID: 'bg-blue-50 text-blue-700 border-blue-200',
  IN_PREPARATION: 'bg-amber-50 text-amber-700 border-amber-200',
  READY: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  DELIVERED: 'bg-surface-variant/20 text-on-surface-variant',
  CANCELLED: 'bg-error/10 text-error border-error/20',
};

export function OrderCard({ order, onClick }: Readonly<OrderCardProps>) {
  const [isDelayed, setIsDelayed] = useState(false);

  useEffect(() => {
    const checkDelay = () => {
      if (order.status !== 'READY' || order.readyNotifiedAt || !order.readyAt) {
        setIsDelayed(false);
        return;
      }

      const readyTime = new Date(order.readyAt).getTime();
      const fiveMinutes = 5 * 60 * 1000;

      setIsDelayed(Date.now() - readyTime > fiveMinutes);
    };

    const timeoutId = setTimeout(checkDelay, 0);
    const intervalId = setInterval(checkDelay, 60000);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  }, [order.status, order.readyNotifiedAt, order.readyAt]);

  const scheduledTime = new Date(order.scheduledFor).toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <article
      onClick={() => onClick(order.id)}
      className="bg-surface-container-lowest rounded-2xl border border-surface-variant/25 p-4 shadow-sm hover:shadow active:scale-[0.98] transition-all cursor-pointer flex flex-col gap-3"
    >
      <header className="flex justify-between items-start">
        <div className="min-w-0 pr-2">
          <h3 className="font-display font-bold text-on-surface text-lg truncate">
            #{order.orderNumber}
          </h3>
          <div className="flex flex-col mt-0.5">
            {order.customerName && (
              <span className="text-sm font-medium text-on-surface-variant truncate">
                {order.customerName}
              </span>
            )}
            <span
              className={
                order.customerName
                  ? 'text-xs text-on-surface-variant/70 truncate mt-0.5'
                  : 'text-sm font-medium text-on-surface-variant truncate'
              }
            >
              {order.customerPhone}
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <span
            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${STATUS_COLORS[order.status]}`}
          >
            {STATUS_LABELS[order.status]}
          </span>
          {isDelayed && (
            <span className="text-[10px] font-bold text-error bg-error/10 px-2 py-0.5 rounded-full animate-pulse border border-error/20">
              Sin notificar
            </span>
          )}
        </div>
      </header>

      <div className="flex justify-between items-center text-sm text-on-surface-variant border-t border-surface-variant/20 pt-3 mt-1">
        <span className="flex items-center gap-1.5 font-medium">
          <Clock className="w-4 h-4 text-on-surface-variant/70" />
          {scheduledTime} <span className="opacity-50">•</span>{' '}
          {order.deliveryMethod === 'PICKUP' ? 'Recoge' : 'Envío'}
        </span>

        {order.total !== undefined && (
          <span className="font-bold text-primary flex items-center gap-1">
            <ShoppingBag className="w-3.5 h-3.5 opacity-70" />${order.total.toLocaleString('es-CO')}
          </span>
        )}
      </div>
    </article>
  );
}
