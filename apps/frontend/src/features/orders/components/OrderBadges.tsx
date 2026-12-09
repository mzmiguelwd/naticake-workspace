import {
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  PackageCheck,
  XCircle,
  type LucideIcon,
} from 'lucide-react';

import {
  ORDER_CARD_MESSAGES,
  ORDER_PAYMENT_STATUS_LABELS,
  ORDER_STATUS_LABELS,
} from '../orders.constants';
import type { OrderPaymentStatus, OrderStatus } from '../orders.types';

const NEUTRAL_PILL = 'border-surface-variant/35 bg-surface-container-lowest text-on-surface';

const STATUS_STYLES: Record<OrderStatus, { pill: string; iconClass: string; icon: LucideIcon }> = {
  PENDING: {
    pill: NEUTRAL_PILL,
    iconClass: 'text-amber-600',
    icon: Clock,
  },
  IN_PREPARATION: {
    pill: NEUTRAL_PILL,
    iconClass: 'text-sky-600',
    icon: Flame,
  },
  READY: {
    pill: NEUTRAL_PILL,
    iconClass: 'text-emerald-600',
    icon: CheckCircle2,
  },
  DELIVERED: {
    pill: 'border-surface-variant/30 bg-surface-container-low/70 text-on-surface-variant',
    iconClass: 'text-on-surface-variant',
    icon: PackageCheck,
  },
  CANCELLED: {
    pill: 'border-error/25 bg-error/10 text-error',
    iconClass: 'text-error',
    icon: XCircle,
  },
};

const PAYMENT_DOT_CLASSES: Record<OrderPaymentStatus, string> = {
  UNPAID: 'bg-amber-500',
  PARTIALLY_PAID: 'bg-sky-500',
  PAID: 'bg-emerald-500',
};

/** Displays the operational workflow status of an order with its matching icon. */
export function OrderStatusBadge({ status }: Readonly<{ status: OrderStatus }>) {
  const { pill, iconClass, icon: Icon } = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${pill}`}
    >
      <Icon className={`h-3 w-3 shrink-0 ${iconClass}`} aria-hidden="true" />
      <span>{ORDER_STATUS_LABELS[status]}</span>
    </span>
  );
}

/** Displays the financial payment status of an order with a subtle semantic dot. */
export function OrderPaymentBadge({
  paymentStatus,
}: Readonly<{ paymentStatus: OrderPaymentStatus }>) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${NEUTRAL_PILL}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${PAYMENT_DOT_CLASSES[paymentStatus]}`}
      />
      <span>{ORDER_PAYMENT_STATUS_LABELS[paymentStatus]}</span>
    </span>
  );
}

export function OrderBulkBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-surface-variant/35 bg-surface-container-low/70 px-2.5 py-0.5 text-[11px] font-semibold text-on-surface-variant">
      <Layers className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
      <span>{ORDER_CARD_MESSAGES.bulkBadge}</span>
    </span>
  );
}
