import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChefHat,
  CirclePlay,
  Clock,
  MessageCircle,
  Store,
} from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import type { Order, OrderStatus } from '../kitchen.types';

interface OrderCardProps {
  order: Order;
  onStatusChange: (id: string, status: OrderStatus) => void;
  onToggleItem: (orderId: string, itemId: string) => void;
}

export function OrderCard({ order, onStatusChange, onToggleItem }: Readonly<OrderCardProps>) {
  const getHeaderAccent = () => {
    if (order.status === 'prep') return 'bg-primary';
    if (order.status === 'pending') return 'bg-secondary';
    return 'bg-tertiary';
  };

  const getTimeBadge = () => {
    if (order.status === 'prep') {
      return (
        <span className="flex items-center gap-1 rounded-md bg-secondary/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-secondary">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          {order.timeAgo}
        </span>
      );
    }
    if (order.status === 'pending') {
      return (
        <span className="flex items-center gap-1 rounded-md bg-surface-variant/30 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-on-surface-variant">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {order.timeAgo}
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 rounded-md bg-tertiary/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-tertiary">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Listo
      </span>
    );
  };

  return (
    <article className="flex w-full flex-col overflow-hidden rounded-2xl border border-surface-variant/20 bg-surface-container-lowest shadow-sm">
      <div className={`h-1.5 w-full ${getHeaderAccent()}`} />

      <div className="flex flex-col gap-4 p-4">
        {/* Cabecera del Ticket */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="text-base font-bold text-on-surface">{order.displayId}</span>
              {getTimeBadge()}
            </div>
            <p className="truncate text-sm font-medium text-on-surface-variant">
              {order.customerName}
            </p>
          </div>
          <a
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tertiary/10 text-tertiary transition-all hover:bg-tertiary/20 active:scale-95"
            href={`https://wa.me/${order.customerPhone.replace(/\s+/g, '')}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Contactar por WhatsApp"
          >
            <MessageCircle className="h-5 w-5 fill-current" aria-hidden="true" />
          </a>
        </div>

        {/* Detalle de Entrega */}
        <div className="flex items-center gap-2 rounded-xl border border-surface-variant/30 bg-surface-variant/20 px-3 py-2">
          <Store className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="text-xs font-semibold text-on-surface-variant">
            {order.deliveryDetail}
          </span>
        </div>

        {/* Lista de Productos */}
        <div className="flex flex-col gap-2">
          {order.items.map((item) => (
            <div key={item.id}>
              {order.status === 'prep' ? (
                <label className="-mx-2 flex cursor-pointer select-none items-start gap-3 rounded-xl p-2 transition-colors hover:bg-surface-variant/10">
                  <input
                    type="checkbox"
                    checked={item.checked ?? false}
                    onChange={() => onToggleItem(order.id, item.id)}
                    className="mt-0.5 h-5 w-5 cursor-pointer rounded border-surface-variant/50 text-primary transition-all focus:ring-primary"
                  />
                  <div className="flex min-w-0 flex-col">
                    <span
                      className={`text-sm font-bold transition-all ${
                        item.checked ? 'text-on-surface-variant/50 line-through' : 'text-on-surface'
                      }`}
                    >
                      {item.quantity}x {item.name}
                    </span>
                    {item.details && (
                      <span
                        className={`mt-0.5 text-[11px] font-medium ${
                          item.checked ? 'text-on-surface-variant/40' : 'text-on-surface-variant'
                        }`}
                      >
                        Empaque: {item.details}
                      </span>
                    )}
                  </div>
                </label>
              ) : (
                <div className="flex items-start justify-between py-1">
                  <div className="flex items-start gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-surface-variant/30 text-xs font-bold text-on-surface">
                      {item.quantity}
                    </span>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-on-surface">{item.name}</span>
                      {item.details && (
                        <span className="mt-0.5 text-[11px] font-medium text-on-surface-variant">
                          Empaque: {item.details}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Acción Principal */}
        <div className="mt-1 border-t border-surface-variant/20 pt-2">
          {order.status === 'pending' && (
            <Button
              variant="soft"
              icon={CirclePlay}
              onClick={() => onStatusChange(order.id, 'prep')}
              className="h-12 w-full"
            >
              Empezar Horneado
            </Button>
          )}

          {order.status === 'prep' && (
            <Button
              icon={ChefHat}
              onClick={() => onStatusChange(order.id, 'ready')}
              className="h-12 w-full"
            >
              Terminar y Marcar Listo
            </Button>
          )}

          {order.status === 'ready' && (
            <Button variant="secondary" icon={CheckCircle2} disabled className="h-12 w-full">
              Pedido en Mostrador
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
