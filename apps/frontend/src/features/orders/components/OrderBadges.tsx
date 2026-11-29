import {
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  PackageCheck,
  Wallet,
  XCircle,
  type LucideIcon,
} from 'lucide-react';

import { ORDER_PAYMENT_STATUS_LABELS, ORDER_STATUS_LABELS } from '../orders.constants';
import type { OrderPaymentStatus, OrderStatus } from '../orders.types';

const STATUS_STYLES: Record<OrderStatus, { classes: string; icon: LucideIcon }> = {
  PENDING: {
    classes: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: Clock,
  },
  IN_PREPARATION: {
    classes: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: Flame,
  },
  READY: {
    classes: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
  DELIVERED: {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: PackageCheck,
  },
  CANCELLED: {
    classes: 'bg-rose-100 text-rose-800 border-rose-200',
    icon: XCircle,
  },
};

const PAYMENT_STATUS_CLASSES: Record<OrderPaymentStatus, string> = {
  UNPAID: 'bg-amber-50 text-amber-800 border-amber-200',
  PARTIALLY_PAID: 'bg-blue-50 text-blue-800 border-blue-200',
  PAID: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

/** Displays the operational workflow status of an order with its matching icon. */
export function OrderStatusBadge({ status }: Readonly<{ status: OrderStatus }>) {
  const { classes, icon: Icon } = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${classes}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{ORDER_STATUS_LABELS[status]}</span>
    </span>
  );
}

/** Displays the financial payment status of an order with a wallet icon. */
export function OrderPaymentBadge({
  paymentStatus,
}: Readonly<{ paymentStatus: OrderPaymentStatus }>) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${PAYMENT_STATUS_CLASSES[paymentStatus]}`}
    >
      <Wallet className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{ORDER_PAYMENT_STATUS_LABELS[paymentStatus]}</span>
    </span>
  );
}

export function OrderBulkBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700">
      <Layers className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>En bloque</span>
    </span>
  );
}
