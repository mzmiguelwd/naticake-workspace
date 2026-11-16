import { useEffect, useState } from 'react';
import type { OrderListItem } from '../orders.types';

interface OrderCardProps {
  order: OrderListItem;
  onClick: (id: string) => void;
}

const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: 'Pendiente pago',
  PAID: 'Pagado',
  IN_PREPARATION: 'En preparación',
  READY: 'Listo',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

export function OrderCard({ order, onClick }: OrderCardProps) {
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

    // Al envolverlo en setTimeout, evitamos el setState síncrono dentro del efecto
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
      className="bg-white rounded-lg shadow-sm border border-gray-100 p-4 active:scale-[0.98] transition-transform cursor-pointer flex flex-col gap-3"
    >
      <header className="flex justify-between items-start">
        <div>
          <h3 className="font-bold text-gray-900 text-lg">#{order.orderNumber}</h3>
          <p className="text-sm text-gray-500">{order.customerName || order.customerPhone}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-xs font-semibold px-2 py-1 rounded bg-gray-100 text-gray-700">
            {STATUS_LABELS[order.status]}
          </span>
          {isDelayed && (
            <span className="text-[10px] font-bold text-white bg-[#98443e] px-2 py-0.5 rounded-full animate-pulse">
              No notificado
            </span>
          )}
        </div>
      </header>

      <div className="flex justify-between text-sm text-gray-600 border-t border-gray-50 pt-2">
        <span className="flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          {scheduledTime} ({order.deliveryMethod === 'PICKUP' ? 'Recoge' : 'Envío'})
        </span>

        {/* El backend garantiza que "total" solo llega si el usuario tiene permiso */}
        {order.total !== undefined && (
          <span className="font-bold text-[#98443e]">${order.total.toLocaleString('es-CO')}</span>
        )}
      </div>
    </article>
  );
}
