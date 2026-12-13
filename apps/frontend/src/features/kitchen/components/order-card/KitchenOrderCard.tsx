import { CalendarClock, Flame, StickyNote, Store, Truck, User } from 'lucide-react';

import { KDS_MESSAGES } from '../../kitchen.constants';
import {
  formatScheduledDateTime,
  getScheduleCountdown,
  type KitchenCardTone,
  kitchenCardTone,
  preparationProgress,
} from '../../kitchen.utils';
import { KitchenCardActions, type KitchenCardActionsProps } from './KitchenCardActions';
import { KitchenCardHeader } from './KitchenCardHeader';
import { KitchenOrderItems } from './KitchenOrderItems';

const M = KDS_MESSAGES.card;

/** Top stripe and border of a card for each tone. */
const TONE_STYLES: Record<KitchenCardTone, { accent: string; border: string }> = {
  ready: { accent: 'bg-tertiary', border: 'border-surface-variant/20' },
  prep: { accent: 'bg-primary', border: 'border-surface-variant/20' },
  prepOverdue: { accent: 'bg-error', border: 'border-error/50 ring-1 ring-error/30' },
  overdue: { accent: 'bg-error', border: 'border-error/50 ring-1 ring-error/30' },
  urgent: { accent: 'bg-amber-500', border: 'border-amber-400 ring-1 ring-amber-300/60' },
  normal: { accent: 'bg-secondary', border: 'border-surface-variant/20' },
};

type KitchenOrderCardProps = KitchenCardActionsProps & { nowMs: number };

/** One order in the kitchen queue: time left or in preparation, delivery, notes and products. */
export function KitchenOrderCard({ nowMs, ...actions }: Readonly<KitchenOrderCardProps>) {
  const { order } = actions;
  const countdown = getScheduleCountdown(order.scheduledFor, order.maxPrepTimeMinutes, nowMs);
  const { elapsedMinutes, isPrepOverdue } = preparationProgress(order, nowMs);
  const tone = TONE_STYLES[kitchenCardTone(order.status, countdown.urgency, isPrepOverdue)];
  const isDelivery = order.deliveryMethod === 'DELIVERY';
  const DeliveryIcon = isDelivery ? Truck : Store;

  return (
    <article
      className={`flex w-full flex-col overflow-hidden rounded-2xl border bg-surface-container-lowest shadow-sm ${tone.border}`}
    >
      <div className={`h-1.5 w-full ${tone.accent}`} />

      <div className="flex flex-col gap-3.5 p-4">
        <KitchenCardHeader
          order={order}
          countdown={countdown}
          elapsedMinutes={elapsedMinutes}
          isPrepOverdue={isPrepOverdue}
        />

        {/* Only the name, to label the package. */}
        {order.customerName && (
          <div className="flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant">
            <User className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{order.customerName}</span>
          </div>
        )}

        <div className="flex flex-col gap-1.5 rounded-xl border border-surface-variant/30 bg-surface-variant/20 px-3 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold tabular-nums text-on-surface">
            <CalendarClock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            {M.deliveryAt(formatScheduledDateTime(order.scheduledFor, nowMs))}
          </span>
          <div className="flex flex-wrap items-center justify-between gap-2 text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <DeliveryIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {isDelivery ? M.delivery : M.pickup}
            </span>
            {order.maxPrepTimeMinutes > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {M.prepEstimate(order.maxPrepTimeMinutes)}
              </span>
            )}
          </div>
        </div>

        {order.deliveryNotes && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
            <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <p className="font-medium leading-snug">{order.deliveryNotes}</p>
          </div>
        )}

        <KitchenOrderItems items={order.items} isChecklist={order.status === 'IN_PREPARATION'} />
        <KitchenCardActions {...actions} />
      </div>
    </article>
  );
}
