import { CheckCircle2, Clock, XCircle, type LucideIcon } from 'lucide-react';

import type { OrderStatus } from '../customers.types';

type Badge = { label: string; className: string; icon: LucideIcon };

/** Typed by status: adding a status to the backend makes this fail to compile. */
const BADGES: Record<OrderStatus, Badge> = {
  PENDING_PAYMENT: {
    label: 'Pendiente de pago',
    className: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: Clock,
  },
  PAID: {
    label: 'Pagado',
    className: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: CheckCircle2,
  },
  IN_PREPARATION: {
    label: 'En preparación',
    className: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: Clock,
  },
  READY: {
    label: 'Listo',
    className: 'bg-teal-100 text-teal-800 border-teal-200',
    icon: CheckCircle2,
  },
  DELIVERED: {
    label: 'Entregado',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
  CANCELLED: {
    label: 'Cancelado',
    className: 'bg-red-100 text-red-800 border-red-200',
    icon: XCircle,
  },
};

export function OrderStatusBadge({ status }: Readonly<{ status: OrderStatus }>) {
  const { label, className, icon: Icon } = BADGES[status];

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold border ${className}`}
    >
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}
