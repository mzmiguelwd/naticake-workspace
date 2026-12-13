import { AlertTriangle, Check, Clock, Sparkles } from 'lucide-react';

import { KDS_MESSAGES } from '../../kitchen.constants';
import type { KdsQueueItem } from '../../kitchen.types';
import { formatOrderNumber, type ScheduleCountdown } from '../../kitchen.utils';

const M = KDS_MESSAGES.card;
const BADGE = 'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold';

const COUNTDOWN_CLASS: Record<ScheduleCountdown['urgency'], string> = {
  overdue: 'bg-error/15 text-error',
  urgent: 'bg-amber-100 text-amber-900',
  normal: 'bg-surface-variant/30 text-on-surface-variant',
};

interface KitchenCardHeaderProps {
  order: KdsQueueItem;
  countdown: ScheduleCountdown;
  elapsedMinutes: number;
  isPrepOverdue: boolean;
}

/** Order number, its event, and the time badge of its column. */
export function KitchenCardHeader({
  order,
  countdown,
  elapsedMinutes,
  isPrepOverdue,
}: Readonly<KitchenCardHeaderProps>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base font-bold tabular-nums text-on-surface">
          {formatOrderNumber(order.orderNumber, order.isTest)}
        </span>
        {order.eventName && (
          <span className={`${BADGE} bg-secondary/15 text-secondary`}>
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {order.eventName}
          </span>
        )}
      </div>

      {order.status === 'PENDING' && (
        <span className={`${BADGE} tabular-nums ${COUNTDOWN_CLASS[countdown.urgency]}`}>
          {countdown.urgency !== 'normal' && (
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {countdown.label}
        </span>
      )}

      {order.status === 'IN_PREPARATION' && (
        <span
          className={`${BADGE} tabular-nums ${
            isPrepOverdue ? 'bg-error/15 text-error' : 'bg-primary/10 text-primary'
          }`}
        >
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {M.elapsed(elapsedMinutes, order.maxPrepTimeMinutes)}
        </span>
      )}

      {order.status === 'READY' && (
        <span className={`${BADGE} bg-tertiary/15 text-tertiary`}>
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          {M.ready}
        </span>
      )}
    </div>
  );
}
