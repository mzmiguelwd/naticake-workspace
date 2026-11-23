import { Ban, Wallet } from 'lucide-react';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import type { OrderListItem, OrderStatus } from '../../../orders/orders.types';
import { CURRENCY_SYMBOL } from '../../pos.constants';
import {
  calculateOrderBalance,
  getCustomerDisplayLabel,
  isOrderFinalStatus,
} from './today-orders.utils';

const STATUS_BADGE_CONFIG: Record<OrderStatus, { label: string; className: string }> = {
  PENDING_PAYMENT: {
    label: 'Pendiente',
    className: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  PARTIALLY_PAID: {
    label: 'Abono',
    className: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  PAID: {
    label: 'Pagado',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  IN_PREPARATION: {
    label: 'En preparación',
    className: 'bg-orange-100 text-orange-800 border-orange-200',
  },
  READY: {
    label: 'Listo',
    className: 'bg-teal-100 text-teal-800 border-teal-200',
  },
  DELIVERED: {
    label: 'Entregado',
    className: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  CANCELLED: {
    label: 'Anulado',
    className: 'bg-error/10 text-error border-error/20',
  },
};

interface TodayOrderCardProps {
  order: OrderListItem;
  onPay: (order: OrderListItem) => void;
  onCancel: (order: OrderListItem) => void;
}

export function TodayOrderCard({ order, onPay, onCancel }: Readonly<TodayOrderCardProps>) {
  const total = order.total ?? 0;
  const paidAmount = order.paidAmount ?? 0;
  const balance = calculateOrderBalance(order);

  const canPay = order.status !== 'CANCELLED' && balance > 0;
  const isCancellable = !isOrderFinalStatus(order.status);
  const isActionable = canPay || isCancellable;

  const badge = STATUS_BADGE_CONFIG[order.status];
  const scheduledTime = new Date(order.scheduledFor).toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className={`flex flex-col rounded-2xl border bg-surface-container-lowest p-4 shadow-sm transition-opacity ${
        isActionable ? 'border-surface-variant/40' : 'border-surface-variant/20 opacity-70'
      }`}
    >
      <div className="mb-3 flex items-start justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <span className="text-sm font-black text-on-surface">#{order.orderNumber}</span>
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badge.className}`}
            >
              {badge.label}
            </span>
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-on-surface-variant">
            {getCustomerDisplayLabel(order)}
          </p>
        </div>

        <div className="text-right">
          <p className="text-sm font-black text-primary">
            {CURRENCY_SYMBOL}
            {formatCatalogPrice(total)}
          </p>
          {canPay && (
            <p className="text-[11px] font-bold text-error">
              Saldo: {CURRENCY_SYMBOL}
              {formatCatalogPrice(balance)}
            </p>
          )}
          <p className="mt-0.5 text-[10px] font-bold text-on-surface-variant">{scheduledTime}</p>
        </div>
      </div>

      {isActionable && (
        <div className="mt-1 flex items-center justify-end gap-2 border-t border-surface-variant/30 pt-3">
          {canPay && (
            <button
              type="button"
              onClick={() => onPay(order)}
              className="flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition-all hover:bg-primary/20 active:scale-95"
            >
              <Wallet className="h-3.5 w-3.5" />
              {paidAmount > 0 ? 'Abonar saldo' : 'Cobrar'}
            </button>
          )}
          {isCancellable && (
            <button
              type="button"
              onClick={() => onCancel(order)}
              className="flex items-center gap-1.5 rounded-lg border border-transparent px-3 py-1.5 text-xs font-bold text-error transition-all hover:border-error/20 hover:bg-error/10 active:scale-95"
            >
              <Ban className="h-3.5 w-3.5" />
              Anular pedido
            </button>
          )}
        </div>
      )}
    </div>
  );
}
