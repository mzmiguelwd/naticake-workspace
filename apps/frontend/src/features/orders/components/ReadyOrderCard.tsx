import { AlertTriangle, CheckCircle2, Clock, MapPin, Phone, Store, User } from 'lucide-react';

import { AsyncButton } from '../../../components/ui/AsyncButton';
import { useCan } from '../../auth/auth.store';
import {
  DELIVERY_METHOD_LABELS,
  ORDERS_PERMISSIONS,
  READY_ORDERS_MESSAGES as MESSAGES,
} from '../orders.constants';
import type { OrderListItem } from '../orders.types';
import {
  formatAmount,
  formatOrderNumber,
  formatScheduled,
  isOverdueNotification,
} from '../orders.utils';

type ReadyOrderCardProps = {
  order: OrderListItem;
  isDelivering: boolean;
  onDeliver: (orderId: string) => void;
};

export function ReadyOrderCard({ order, isDelivering, onDeliver }: Readonly<ReadyOrderCardProps>) {
  const canDeliver = useCan(ORDERS_PERMISSIONS.deliver);
  const unitCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const DeliveryIcon = order.deliveryMethod === 'PICKUP' ? Store : MapPin;

  return (
    <div className="flex flex-col rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm transition-all hover:shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-variant/15 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-lg font-black text-on-surface tracking-tight">
            {formatOrderNumber(order)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {MESSAGES.ready}
          </span>
          {isOverdueNotification(order) && (
            <span
              data-testid="badge-unnotified"
              className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 border border-amber-300"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {MESSAGES.notNotified}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-on-surface-variant font-medium">
          <Clock className="w-3.5 h-3.5 text-on-surface-variant/70" />
          <span>
            {MESSAGES.delivery}: {formatScheduled(order.scheduledFor)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-3 text-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-on-surface font-medium">
            <User className="w-4 h-4 text-primary shrink-0" />
            <span>{order.customerName ?? MESSAGES.counterCustomer}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            <Phone className="w-3.5 h-3.5 text-on-surface-variant/70 shrink-0" />
            <span>{order.customerPhone}</span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface">
            <DeliveryIcon className="w-4 h-4 text-primary shrink-0" />
            <span>{DELIVERY_METHOD_LABELS[order.deliveryMethod]}</span>
          </div>
          {order.deliveryAddress && (
            <p className="text-xs text-on-surface-variant truncate">{order.deliveryAddress}</p>
          )}
          {order.deliveryNotes && (
            <p className="text-[11px] text-on-surface-variant/80 italic">
              {MESSAGES.note}: {order.deliveryNotes}
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-surface-variant/15 py-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5 block">
          {MESSAGES.products} ({unitCount})
        </span>
        <ul className="space-y-1 text-sm text-on-surface">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between items-center text-xs">
              <span className="font-medium">
                {item.quantity}x {item.name}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center justify-between border-t border-surface-variant/15 pt-3">
        {order.total === undefined ? (
          <div />
        ) : (
          <div className="flex flex-col">
            <span className="text-[10px] text-on-surface-variant uppercase font-medium">
              {MESSAGES.total}
            </span>
            <span className="text-base font-bold text-primary">{formatAmount(order.total)}</span>
          </div>
        )}

        {canDeliver && (
          <AsyncButton
            isLoading={isDelivering}
            loadingText={MESSAGES.delivering}
            onClick={() => onDeliver(order.id)}
            className="px-5 py-2.5 rounded-xl font-bold text-sm bg-primary hover:bg-primary/90 text-white shadow-sm hover:shadow active:scale-95 transition-all"
          >
            {MESSAGES.deliver}
          </AsyncButton>
        )}
      </div>
    </div>
  );
}
