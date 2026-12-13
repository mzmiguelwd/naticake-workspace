import {
  BellRing,
  Bike,
  CheckCircle2,
  ChefHat,
  CirclePlay,
  MessageCircleCheck,
  Undo2,
} from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { formatBogotaTime } from '../../../../utils/date';
import { KDS_MESSAGES } from '../../kitchen.constants';
import type { KdsQueueItem, KdsTransitionTarget } from '../../kitchen.types';

const M = KDS_MESSAGES.card;
const DIVIDER = 'mt-1 border-t border-surface-variant/20 pt-3';

export interface KitchenCardActionsProps {
  order: KdsQueueItem;
  canAdvance: boolean;
  canDeliver: boolean;
  busyTarget: KdsTransitionTarget | null;
  onTransition: (order: KdsQueueItem, to: KdsTransitionTarget) => void;
  isNotifying: boolean;
  onNotify: (order: KdsQueueItem) => void;
}

/** Tells a WhatsApp customer it is ready or on the way; telling is up to the team. */
function CustomerNotice({
  order,
  disabled,
  isNotifying,
  onNotify,
}: Readonly<{
  order: KdsQueueItem;
  disabled: boolean;
  isNotifying: boolean;
  onNotify: (order: KdsQueueItem) => void;
}>) {
  const isDelivery = order.deliveryMethod === 'DELIVERY';
  return (
    <div className={DIVIDER}>
      {order.readyNotifiedAt ? (
        <span
          data-testid="customer-notified"
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
        >
          <MessageCircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {M.notified(formatBogotaTime(order.readyNotifiedAt))}
        </span>
      ) : (
        <Button
          variant="soft"
          icon={isDelivery ? Bike : BellRing}
          isLoading={isNotifying}
          loadingText={M.notifying}
          disabled={disabled || isNotifying}
          onClick={() => onNotify(order)}
          className="h-12 w-full"
        >
          {isDelivery ? M.notifyOnTheWay : M.notifyReady}
        </Button>
      )}
    </div>
  );
}

/** Undo one step: an icon button with its name for screen readers. */
function BackButton({
  label,
  ...props
}: Readonly<{ label: string; disabled: boolean; onClick: () => void }>) {
  return (
    <Button
      variant="secondary"
      icon={Undo2}
      aria-label={label}
      className="h-12 shrink-0 px-3"
      {...props}
    >
      <span className="sr-only">{label}</span>
    </Button>
  );
}

/** The next step of the order (start, ready, deliver), the step back, and the WhatsApp notice. */
export function KitchenCardActions({
  order,
  canAdvance,
  canDeliver,
  busyTarget,
  onTransition,
  isNotifying,
  onNotify,
}: Readonly<KitchenCardActionsProps>) {
  const isBusy = busyTarget !== null;
  const { status } = order;
  const move = (to: KdsTransitionTarget) => () => onTransition(order, to);
  const showNotice =
    status === 'READY' &&
    order.source === 'WHATSAPP' &&
    (order.readyNotifiedAt !== null || canDeliver);
  const showActions = status === 'READY' || canAdvance;

  return (
    <>
      {showNotice && (
        <CustomerNotice
          order={order}
          disabled={isBusy}
          isNotifying={isNotifying}
          onNotify={onNotify}
        />
      )}

      {showActions && (
        <div className={`flex items-center gap-2 ${DIVIDER}`}>
          {status === 'PENDING' && (
            <Button
              variant="soft"
              icon={CirclePlay}
              isLoading={busyTarget === 'IN_PREPARATION'}
              loadingText={M.starting}
              disabled={isBusy}
              onClick={move('IN_PREPARATION')}
              className="h-12 w-full"
            >
              {M.start}
            </Button>
          )}

          {status === 'IN_PREPARATION' && (
            <>
              <BackButton label={M.backToPending} disabled={isBusy} onClick={move('PENDING')} />
              <Button
                icon={ChefHat}
                isLoading={busyTarget === 'READY'}
                loadingText={M.markingReady}
                disabled={isBusy}
                onClick={move('READY')}
                className="h-12 flex-1"
              >
                {M.markReady}
              </Button>
            </>
          )}

          {status === 'READY' && (
            <>
              {canAdvance && (
                <BackButton
                  label={M.backToPreparation}
                  disabled={isBusy}
                  onClick={move('IN_PREPARATION')}
                />
              )}
              {canDeliver ? (
                <Button
                  variant="secondary"
                  icon={CheckCircle2}
                  isLoading={busyTarget === 'DELIVERED'}
                  loadingText={M.delivering}
                  disabled={isBusy}
                  onClick={move('DELIVERED')}
                  className="h-12 flex-1"
                >
                  {M.deliver}
                </Button>
              ) : (
                <Button variant="secondary" icon={CheckCircle2} disabled className="h-12 flex-1">
                  {M.readyForDelivery}
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
