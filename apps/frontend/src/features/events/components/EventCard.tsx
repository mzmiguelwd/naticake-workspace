import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, MapPin, Pencil, Power, ReceiptText, Trash2 } from 'lucide-react';

import type { EventItem } from '../events.types';
import { formatEventDate } from '../events.utils';

interface EventCardProps {
  event: EventItem;
  canManage: boolean;
  isBusy: boolean;
  onEdit: (event: EventItem) => void;
  onToggleStatus: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

export function EventCard({
  event,
  canManage,
  isBusy,
  onEdit,
  onToggleStatus,
  onDelete,
}: Readonly<EventCardProps>) {
  const isActive = event.status === 'ACTIVE';
  const hasOrders = event._count.orders > 0;

  return (
    <article className="overflow-hidden rounded-2xl border border-surface-variant/30 bg-surface-container-lowest shadow-sm">
      {event.imageUrl && (
        <div className="h-40 w-full overflow-hidden border-b border-surface-variant/20 bg-surface-variant/20">
          <img
            src={event.imageUrl}
            alt={`Stand de ${event.name}`}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      )}

      <div className="flex flex-col gap-4 p-4">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="wrap-break-word text-base font-bold text-on-surface">{event.name}</h2>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                isActive
                  ? 'border border-primary/20 bg-primary/10 text-primary'
                  : 'border border-surface-variant/40 bg-surface-variant/20 text-on-surface-variant'
              }`}
            >
              {isActive ? 'Activo' : 'Cerrado'}
            </span>
          </div>

          <div className="flex flex-col gap-1.5 text-xs text-on-surface-variant">
            <div className="flex items-start gap-1.5">
              <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <div className="flex flex-col">
                <span>
                  <strong className="font-semibold text-on-surface">Inicio:</strong>{' '}
                  {formatEventDate(event.startsAt)}
                </span>
                <span>
                  <strong className="font-semibold text-on-surface">Fin:</strong>{' '}
                  {formatEventDate(event.endsAt)}
                </span>
              </div>
            </div>

            {event.location && (
              <span className="flex items-start gap-1.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="wrap-break-word">{event.location}</span>
              </span>
            )}

            <span className="flex items-center gap-1.5 tabular-nums">
              <ReceiptText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {event._count.orders === 1
                  ? '1 pedido asociado'
                  : `${event._count.orders} pedidos asociados`}
              </span>
            </span>
          </div>

          {event.notes && (
            <p className="wrap-break-word text-xs text-on-surface-variant/80">{event.notes}</p>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-surface-variant/20 pt-3 sm:flex-row sm:items-center sm:justify-between">
          {canManage && (
            <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-surface-variant/30 bg-surface/50 px-3 py-2 text-xs font-semibold text-on-surface transition-all hover:bg-surface-variant/20 active:scale-95"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Editar</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onToggleStatus(event)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-surface-variant/30 bg-surface/50 px-3 py-2 text-xs font-semibold text-on-surface transition-all hover:bg-surface-variant/20 active:scale-95 disabled:opacity-50"
              >
                <Power className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isActive ? 'Cerrar' : 'Reabrir'}</span>
              </button>

              <button
                type="button"
                disabled={hasOrders}
                title={
                  hasOrders
                    ? 'No se puede eliminar porque tiene pedidos asociados'
                    : 'Eliminar evento'
                }
                onClick={() => onDelete(event)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-surface-variant/30 bg-surface/50 px-3 py-2 text-xs font-semibold text-error transition-all hover:border-error/30 hover:bg-error/10 active:scale-95 disabled:cursor-not-allowed disabled:text-on-surface-variant/40 disabled:active:scale-100 disabled:hover:border-surface-variant/30 disabled:hover:bg-surface/50"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Eliminar</span>
              </button>
            </div>
          )}

          <Link
            to={`/events/${event.id}`}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary/25 bg-primary/10 px-4 py-2 text-xs font-bold text-primary transition-all hover:bg-primary/15 active:scale-[0.99] sm:ml-auto sm:w-auto"
          >
            <span>Ver detalle</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
