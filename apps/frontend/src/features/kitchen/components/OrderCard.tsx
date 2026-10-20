import {
  AlertTriangle,
  Clock,
  Check,
  MessageCircle,
  Store,
  ChefHat,
  CheckCircle2,
  CirclePlay,
} from 'lucide-react';

import type { Order, OrderStatus } from '../../../types/index';

interface OrderCardProps {
  order: Order;
  onStatusChange: (id: string, status: OrderStatus) => void;
  onToggleItem: (orderId: string, itemId: string) => void;
}

export function OrderCard({ order, onStatusChange, onToggleItem }: Readonly<OrderCardProps>) {
  // Barra superior decorativa según estado
  const getHeaderAccent = () => {
    if (order.status === 'prep') return 'bg-primary';
    if (order.status === 'pending') return 'bg-secondary';
    return 'bg-tertiary';
  };

  const getTimeBadge = () => {
    if (order.status === 'prep')
      return (
        <span className="px-2 py-1 rounded-md bg-secondary/10 text-secondary text-[10px] font-bold uppercase tracking-wide flex items-center gap-1">
          <AlertTriangle className="w-3.5 h-3.5" />
          {order.timeAgo}
        </span>
      );
    if (order.status === 'pending')
      return (
        <span className="px-2 py-1 rounded-md bg-surface-variant/30 text-on-surface-variant text-[10px] font-bold uppercase tracking-wide flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          {order.timeAgo}
        </span>
      );
    return (
      <span className="px-2 py-1 rounded-md bg-tertiary/10 text-tertiary text-[10px] font-bold uppercase tracking-wide flex items-center gap-1">
        <Check className="w-3.5 h-3.5" />
        Listo
      </span>
    );
  };

  return (
    <article className="flex flex-col w-full bg-surface-container-lowest rounded-2xl shadow-sm border border-surface-variant/20 overflow-hidden">
      <div className={`h-1.5 w-full ${getHeaderAccent()}`}></div>

      <div className="p-4 flex flex-col gap-4">
        {/* Cabecera del Ticket */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-base font-bold text-on-surface">{order.displayId}</span>
              {getTimeBadge()}
            </div>
            <p className="text-sm font-medium text-on-surface-variant truncate">
              {order.customerName}
            </p>
          </div>
          <a
            className="w-10 h-10 rounded-full bg-tertiary/10 text-tertiary flex items-center justify-center hover:bg-tertiary/20 active:scale-95 transition-all shrink-0"
            href={`https://wa.me/${order.customerPhone.replace(/\s+/g, '')}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Contactar por WhatsApp"
          >
            <MessageCircle className="w-5 h-5 fill-current" />
          </a>
        </div>

        {/* Detalle de Entrega */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-variant/20 border border-surface-variant/30">
          <Store className="text-primary w-4 h-4 shrink-0" />
          <span className="text-xs font-semibold text-on-surface-variant">
            {order.deliveryDetail}
          </span>
        </div>

        {/* Lista de Productos (Limpios, sin modificadores complejos) */}
        <div className="flex flex-col gap-2">
          {order.items.map((item) => (
            <div key={item.id} className="group">
              {order.status === 'prep' ? (
                <label className="flex items-start gap-3 p-2 -mx-2 rounded-xl hover:bg-surface-variant/10 cursor-pointer select-none transition-colors">
                  <input
                    type="checkbox"
                    checked={item.checked || false}
                    onChange={() => onToggleItem(order.id, item.id)}
                    className="w-5 h-5 mt-0.5 rounded border-surface-variant/50 text-primary focus:ring-primary cursor-pointer transition-all"
                  />
                  <div className="flex flex-col min-w-0">
                    <span
                      className={`text-sm font-bold transition-all ${item.checked ? 'text-on-surface-variant/50 line-through' : 'text-on-surface'}`}
                    >
                      {item.quantity}x {item.name}
                    </span>
                    {item.details && (
                      <span
                        className={`text-[11px] font-medium mt-0.5 ${item.checked ? 'text-on-surface-variant/40' : 'text-on-surface-variant'}`}
                      >
                        Empaque: {item.details}
                      </span>
                    )}
                  </div>
                </label>
              ) : (
                <div className="flex items-start justify-between py-1">
                  <div className="flex items-start gap-2">
                    <span className="w-6 h-6 rounded-md bg-surface-variant/30 text-on-surface font-bold text-xs flex items-center justify-center shrink-0">
                      {item.quantity}
                    </span>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-on-surface">{item.name}</span>
                      {item.details && (
                        <span className="text-[11px] font-medium text-on-surface-variant mt-0.5">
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

        {/* Botón de Acción Principal Único */}
        <div className="pt-2 border-t border-surface-variant/20 mt-1">
          {order.status === 'pending' && (
            <button
              onClick={() => onStatusChange(order.id, 'prep')}
              className="w-full h-12 rounded-xl bg-secondary/10 text-secondary hover:bg-secondary/20 text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <CirclePlay className="w-5 h-5" />
              <span>Empezar Horneado</span>
            </button>
          )}

          {order.status === 'prep' && (
            <button
              onClick={() => onStatusChange(order.id, 'ready')}
              className="w-full h-12 rounded-xl bg-primary text-on-primary text-sm font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.98] transition-all"
            >
              <ChefHat className="w-5 h-5" />
              <span>Terminar y Marcar Listo</span>
            </button>
          )}

          {order.status === 'ready' && (
            <button
              disabled
              className="w-full h-12 rounded-xl bg-tertiary/10 text-tertiary text-sm font-bold flex items-center justify-center gap-2 opacity-70"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Pedido en Mostrador</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
