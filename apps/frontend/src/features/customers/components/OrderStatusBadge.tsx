import { CheckCircle2, Clock, XCircle, Package, Truck, type LucideIcon } from 'lucide-react';
import type { OrderStatus } from '../customers.types';

type Badge = { label: string; className: string; icon: LucideIcon };

const BADGES: Record<OrderStatus, Badge> = {
  PENDING_PAYMENT: {
    label: 'Pendiente',
    className: 'bg-surface-variant/30 text-on-surface-variant border-surface-variant/20',
    icon: Clock,
  },
  PAID: {
    label: 'Pagado',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: CheckCircle2,
  },
  IN_PREPARATION: {
    label: 'Cocina',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Package,
  },
  READY: {
    label: 'Listo',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  DELIVERED: {
    label: 'Entregado',
    className: 'bg-surface-variant/20 text-on-surface-variant border-transparent',
    icon: Truck,
  },
  CANCELLED: {
    label: 'Cancelado',
    className: 'bg-error/10 text-error border-error/20',
    icon: XCircle,
  },
};

export function OrderStatusBadge({ status }: Readonly<{ status: OrderStatus }>) {
  const { label, className, icon: Icon } = BADGES[status];

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase tracking-wider ${className}`}
    >
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}
