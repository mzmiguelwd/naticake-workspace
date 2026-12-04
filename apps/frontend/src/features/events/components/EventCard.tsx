import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  Maximize2,
  Pencil,
  Power,
  ReceiptText,
  Trash2,
} from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { ImagePreviewDialog } from '../../../components/ui/ImagePreviewDialog';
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
  const [isImageOpen, setIsImageOpen] = useState(false);

  const isActive = event.status === 'ACTIVE';
  const cardStyle = isActive
    ? 'border-surface-variant/25 bg-surface-container-lowest shadow-sm'
    : 'border-dashed border-surface-variant/40 bg-surface-container-low/60';

  return (
    <article
      className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${cardStyle}`}
    >
      {event.imageUrl && (
        <button
          type="button"
          onClick={() => setIsImageOpen(true)}
          aria-label={`Ver foto completa de ${event.name}`}
          className="group relative block h-40 w-full cursor-zoom-in overflow-hidden border-b border-surface-variant/20 bg-surface-variant/20 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        >
          <img
            src={event.imageUrl}
            alt={`Stand de ${event.name}`}
            className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
              isActive ? '' : 'opacity-75 grayscale'
            }`}
            loading="lazy"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-surface/85 px-2 py-1 text-[11px] font-semibold text-on-surface shadow-sm backdrop-blur-sm transition-colors group-hover:bg-surface"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Ver foto</span>
          </span>
        </button>
      )}

      <div className="flex flex-col gap-4 p-4">
        <div
          className={`min-w-0 space-y-2 transition-opacity duration-200 ${isActive ? '' : 'opacity-75'}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="wrap-break-word text-base font-bold text-on-surface">{event.name}</h2>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                isActive
                  ? 'border border-tertiary/20 bg-tertiary/10 text-tertiary'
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
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                icon={Pencil}
                disabled={isBusy}
                onClick={() => onEdit(event)}
              >
                Editar
              </Button>
              <Button
                size="sm"
                variant={isActive ? 'dangerGhost' : 'soft'}
                icon={Power}
                disabled={isBusy}
                onClick={() => onToggleStatus(event)}
              >
                {isActive ? 'Cerrar' : 'Reabrir'}
              </Button>
              <Button
                size="sm"
                variant="dangerGhost"
                icon={Trash2}
                disabled={isBusy}
                onClick={() => onDelete(event)}
              >
                Eliminar
              </Button>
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

      {isImageOpen && event.imageUrl && (
        <ImagePreviewDialog
          src={event.imageUrl}
          alt={`Stand de ${event.name}`}
          title={event.name}
          onClose={() => setIsImageOpen(false)}
        />
      )}
    </article>
  );
}
