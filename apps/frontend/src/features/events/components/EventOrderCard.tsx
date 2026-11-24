import { Banknote, Clock, Phone, User } from 'lucide-react';

import { ORDER_PAYMENT_STATUS_LABELS, ORDER_STATUS_LABELS } from '../../orders/orders.constants';
import type { OrderListItem, OrderPaymentStatus, OrderStatus } from '../../orders/orders.types';
import { formatEventDate } from '../events.formatters';
import { formatCurrency } from '../../../utils/currency';

const STATUS_BADGE_STYLES: Record<OrderStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  IN_PREPARATION: 'bg-blue-100 text-blue-800 border-blue-200',
  READY: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  DELIVERED: 'bg-slate-100 text-slate-700 border-slate-200',
  CANCELLED: 'bg-rose-100 text-rose-800 border-rose-200',
};

const PAYMENT_BADGE_STYLES: Record<OrderPaymentStatus, string> = {
  UNPAID: 'bg-amber-50 text-amber-800 border-amber-200',
  PARTIALLY_PAID: 'bg-blue-50 text-blue-800 border-blue-200',
  PAID: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

interface EventOrderCardProps {
  order: OrderListItem;
  canViewFinancials: boolean;
  canConfirmPayments: boolean;
  onRecordPayment: (order: OrderListItem) => void;
}

export function EventOrderCard({
  order,
  canViewFinancials,
  canConfirmPayments,
  onRecordPayment,
}: Readonly<EventOrderCardProps>) {
  const total = order.total ?? 0;
  const paidAmount = order.paidAmount ?? 0;
  const balance = Math.max(0, Math.round((total - paidAmount) * 100) / 100);
  const canPay =
    canConfirmPayments &&
    canViewFinancials &&
    order.status !== 'CANCELLED' &&
    order.paymentStatus !== 'PAID' &&
    balance > 0;

  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-4 shadow-sm sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-black text-on-surface">
            #{order.isTest ? `T-${order.orderNumber}` : order.orderNumber}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_BADGE_STYLES[order.status]}`}
          >
            {ORDER_STATUS_LABELS[order.status]}
          </span>
          {order.status !== 'CANCELLED' && (
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${PAYMENT_BADGE_STYLES[order.paymentStatus]}`}
            >
              {ORDER_PAYMENT_STATUS_LABELS[order.paymentStatus]}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-variant">
          <span className="inline-flex items-center gap-1">
            <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {order.customerName ?? 'Cliente mostrador'}
          </span>
          {order.customerPhone && (
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {order.customerPhone}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {formatEventDate(order.createdAt)}
          </span>
        </div>

        <p className="text-xs text-on-surface-variant">
          {order.items.map((item) => `${item.quantity}× ${item.name}`).join(' · ')}
        </p>

        {canViewFinancials && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs">
            <span className="text-on-surface-variant">
              Total: <strong className="font-bold text-on-surface">{formatCurrency(total)}</strong>
            </span>
            <span className="text-on-surface-variant">
              Abonado:{' '}
              <strong className="font-bold text-emerald-700">{formatCurrency(paidAmount)}</strong>
            </span>
            {order.status !== 'CANCELLED' && (
              <span className="text-on-surface-variant">
                Saldo:{' '}
                <strong
                  className={`font-bold ${
                    balance > 0 ? 'text-amber-700' : 'text-on-surface-variant'
                  }`}
                >
                  {formatCurrency(balance)}
                </strong>
              </span>
            )}
          </div>
        )}
      </div>

      {canPay && (
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={() => onRecordPayment(order)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-on-primary shadow-sm transition-all hover:opacity-90 active:scale-95 sm:w-auto"
          >
            <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
            Registrar abono
          </button>
        </div>
      )}
    </div>
  );
}
