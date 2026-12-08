import { useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Bike,
  CalendarClock,
  Check,
  CheckCircle2,
  ChefHat,
  CirclePlay,
  Clock,
  Flame,
  MessageCircleCheck,
  Sparkles,
  StickyNote,
  Store,
  Truck,
  Undo2,
  User,
} from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import type { KdsQueueItem, KdsTransitionTarget } from '../kitchen.types';
import {
  formatOrderNumber,
  formatScheduledDateTime,
  getElapsedMinutes,
  getScheduleCountdown,
  type ScheduleUrgency,
} from '../kitchen.utils';

interface KitchenOrderCardProps {
  order: KdsQueueItem;
  nowMs: number;
  canAdvance: boolean;
  canDeliver: boolean;
  busyTarget: KdsTransitionTarget | null;
  onTransition: (order: KdsQueueItem, to: KdsTransitionTarget) => void;
  isNotifying: boolean;
  onNotify: (order: KdsQueueItem) => void;
}

function getAccentClass(
  status: KdsQueueItem['status'],
  isPrepOverdue: boolean,
  urgency: ScheduleUrgency,
): string {
  if (status === 'READY') return 'bg-tertiary';
  if (status === 'IN_PREPARATION') return isPrepOverdue ? 'bg-error' : 'bg-primary';
  if (urgency === 'overdue') return 'bg-error';
  if (urgency === 'urgent') return 'bg-amber-500';
  return 'bg-secondary';
}

function getCardBorderClass(
  status: KdsQueueItem['status'],
  isPrepOverdue: boolean,
  urgency: ScheduleUrgency,
): string {
  if (status === 'IN_PREPARATION' && isPrepOverdue) return 'border-error/50 ring-1 ring-error/30';
  if (status === 'PENDING' && urgency === 'overdue') return 'border-error/50 ring-1 ring-error/30';
  if (status === 'PENDING' && urgency === 'urgent') {
    return 'border-amber-400 ring-1 ring-amber-300/60';
  }
  return 'border-surface-variant/20';
}

function getCountdownBadgeClass(urgency: ScheduleUrgency): string {
  if (urgency === 'overdue') return 'bg-error/15 text-error';
  if (urgency === 'urgent') return 'bg-amber-100 text-amber-900';
  return 'bg-surface-variant/30 text-on-surface-variant';
}

export function KitchenOrderCard({
  order,
  nowMs,
  canAdvance,
  canDeliver,
  busyTarget,
  onTransition,
  isNotifying,
  onNotify,
}: Readonly<KitchenOrderCardProps>) {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const isBusy = busyTarget !== null;

  const isPending = order.status === 'PENDING';
  const isInPrep = order.status === 'IN_PREPARATION';
  const isReady = order.status === 'READY';

  const countdown = getScheduleCountdown(order.scheduledFor, order.maxPrepTimeMinutes, nowMs);
  const elapsedMinutes = isInPrep ? getElapsedMinutes(order.preparationStartedAt, nowMs) : 0;
  const isPrepOverdue =
    isInPrep && order.maxPrepTimeMinutes > 0 && elapsedMinutes > order.maxPrepTimeMinutes;

  const displayNumber = formatOrderNumber(order.orderNumber, order.isTest);
  const scheduledLabel = formatScheduledDateTime(order.scheduledFor, nowMs);
  const DeliveryIcon = order.deliveryMethod === 'DELIVERY' ? Truck : Store;
  const deliveryLabel = order.deliveryMethod === 'DELIVERY' ? 'Domicilio' : 'Retiro en tienda';

  const accentClass = getAccentClass(order.status, isPrepOverdue, countdown.urgency);
  const borderClass = getCardBorderClass(order.status, isPrepOverdue, countdown.urgency);
  const countdownBadgeClass = getCountdownBadgeClass(countdown.urgency);

  const showActionArea = (isPending && canAdvance) || (isInPrep && canAdvance) || isReady;
  // Telling the customer is up to the operator (e.g. when the driver leaves), not automatic.
  const showNotice =
    isReady && order.source === 'WHATSAPP' && (order.readyNotifiedAt !== null || canDeliver);
  const isDelivery = order.deliveryMethod === 'DELIVERY';

  function toggleItem(itemId: string) {
    setCheckedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  }

  return (
    <article
      className={`flex w-full flex-col overflow-hidden rounded-2xl border bg-surface-container-lowest shadow-sm ${borderClass}`}
    >
      <div className={`h-1.5 w-full ${accentClass}`} />

      <div className="flex flex-col gap-3.5 p-4">
        {/* Cabecera: número y estado/tiempo */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-bold tabular-nums text-on-surface">
              {displayNumber}
            </span>

            {order.eventName && (
              <span className="inline-flex items-center gap-1 rounded-md bg-secondary/15 px-2 py-0.5 text-[11px] font-bold text-secondary">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {order.eventName}
              </span>
            )}
          </div>

          {isPending && (
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${countdownBadgeClass}`}
            >
              {countdown.urgency !== 'normal' && (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {countdown.label}
            </span>
          )}

          {isInPrep && (
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                isPrepOverdue ? 'bg-error/15 text-error' : 'bg-primary/10 text-primary'
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {elapsedMinutes} min
              {order.maxPrepTimeMinutes > 0 && ` / ${order.maxPrepTimeMinutes} min`}
            </span>
          )}

          {isReady && (
            <span className="inline-flex items-center gap-1 rounded-md bg-tertiary/15 px-2 py-0.5 text-[11px] font-bold text-tertiary">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Listo
            </span>
          )}
        </div>

        {/* Cliente (solo nombre para marcar empaque) */}
        {order.customerName && (
          <div className="flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant">
            <User className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{order.customerName}</span>
          </div>
        )}

        {/* Contexto operativo: fecha/hora programada, método de entrega y tiempo estimado */}
        <div className="flex flex-col gap-1.5 rounded-xl border border-surface-variant/30 bg-surface-variant/20 px-3 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold tabular-nums text-on-surface">
            <CalendarClock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            Entrega: {scheduledLabel}
          </span>

          <div className="flex flex-wrap items-center justify-between gap-2 text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <DeliveryIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {deliveryLabel}
            </span>

            {order.maxPrepTimeMinutes > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Prep. est.: {order.maxPrepTimeMinutes} min
              </span>
            )}
          </div>
        </div>

        {/* Notas de empaque / entrega */}
        {order.deliveryNotes && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
            <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <p className="font-medium leading-snug">{order.deliveryNotes}</p>
          </div>
        )}

        {/* Productos (interactivos en preparación para tachar localmente) */}
        <ul className="flex flex-col gap-2">
          {order.items.map((item) => {
            const isChecked = Boolean(checkedItems[item.id]);

            if (isInPrep) {
              return (
                <li key={item.id}>
                  <label className="-mx-2 flex cursor-pointer select-none items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-surface-variant/15">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleItem(item.id)}
                      className="h-5 w-5 cursor-pointer rounded border-surface-variant/50 text-primary focus:ring-primary"
                    />
                    <span
                      className={`text-sm font-bold tabular-nums transition-colors ${
                        isChecked ? 'text-on-surface-variant/50 line-through' : 'text-on-surface'
                      }`}
                    >
                      {item.quantity}x {item.name}
                    </span>
                  </label>
                </li>
              );
            }

            return (
              <li key={item.id} className="flex items-start gap-2.5">
                <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md bg-surface-variant/30 px-1.5 text-xs font-bold tabular-nums text-on-surface">
                  {item.quantity}x
                </span>
                <span className="text-sm font-bold text-on-surface">{item.name}</span>
              </li>
            );
          })}
        </ul>

        {/* Aviso al cliente (WhatsApp) */}
        {showNotice && (
          <div className="mt-1 border-t border-surface-variant/20 pt-3">
            {order.readyNotifiedAt ? (
              <span
                data-testid="customer-notified"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
              >
                <MessageCircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Cliente avisado ·{' '}
                {new Intl.DateTimeFormat('es-CO', {
                  timeZone: 'America/Bogota',
                  hour: 'numeric',
                  minute: '2-digit',
                }).format(new Date(order.readyNotifiedAt))}
              </span>
            ) : (
              <Button
                variant="soft"
                icon={isDelivery ? Bike : BellRing}
                isLoading={isNotifying}
                loadingText="Avisando…"
                disabled={isBusy || isNotifying}
                onClick={() => onNotify(order)}
                className="h-12 w-full"
              >
                {isDelivery ? 'Avisar que salió' : 'Avisar que está listo'}
              </Button>
            )}
          </div>
        )}

        {/* Acciones */}
        {showActionArea && (
          <div className="mt-1 flex items-center gap-2 border-t border-surface-variant/20 pt-3">
            {isPending && canAdvance && (
              <Button
                variant="soft"
                icon={CirclePlay}
                isLoading={busyTarget === 'IN_PREPARATION'}
                loadingText="Iniciando…"
                disabled={isBusy}
                onClick={() => onTransition(order, 'IN_PREPARATION')}
                className="h-12 w-full"
              >
                Iniciar preparación
              </Button>
            )}

            {isInPrep && canAdvance && (
              <>
                <Button
                  variant="secondary"
                  icon={Undo2}
                  disabled={isBusy}
                  aria-label="Devolver a por preparar"
                  onClick={() => onTransition(order, 'PENDING')}
                  className="h-12 shrink-0 px-3"
                >
                  <span className="sr-only">Devolver a por preparar</span>
                </Button>
                <Button
                  icon={ChefHat}
                  isLoading={busyTarget === 'READY'}
                  loadingText="Marcando listo…"
                  disabled={isBusy}
                  onClick={() => onTransition(order, 'READY')}
                  className="h-12 flex-1"
                >
                  Marcar como listo
                </Button>
              </>
            )}

            {isReady && (
              <>
                {canAdvance && (
                  <Button
                    variant="secondary"
                    icon={Undo2}
                    disabled={isBusy}
                    aria-label="Devolver a en preparación"
                    onClick={() => onTransition(order, 'IN_PREPARATION')}
                    className="h-12 shrink-0 px-3"
                  >
                    <span className="sr-only">Devolver a en preparación</span>
                  </Button>
                )}
                {canDeliver ? (
                  <Button
                    variant="secondary"
                    icon={CheckCircle2}
                    isLoading={busyTarget === 'DELIVERED'}
                    loadingText="Entregando…"
                    disabled={isBusy}
                    onClick={() => onTransition(order, 'DELIVERED')}
                    className="h-12 flex-1"
                  >
                    Marcar entregado
                  </Button>
                ) : (
                  <Button variant="secondary" icon={CheckCircle2} disabled className="h-12 flex-1">
                    Listo para entrega
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
