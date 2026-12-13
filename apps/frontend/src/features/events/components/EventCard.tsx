import { ArrowRight, Pencil, Power, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { EVENTS_MESSAGES, EVENTS_PATH } from '../events.constants';
import type { EventItem } from '../events.types';
import { EventPhoto } from './EventPhoto';
import { EventSchedule } from './EventSchedule';
import { EventStatusBadge } from './EventStatusBadge';

const M = EVENTS_MESSAGES.card;

interface EventCardProps {
  event: EventItem;
  canManage: boolean;
  isBusy: boolean;
  onEdit: (event: EventItem) => void;
  onToggleStatus: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

/** An event in the list: photo, status, dates, order count, admin actions and the detail link. */
export function EventCard({
  event,
  canManage,
  isBusy,
  onEdit,
  onToggleStatus,
  onDelete,
}: Readonly<EventCardProps>) {
  const isActive = event.status === 'ACTIVE';
  const cardStyle = isActive
    ? 'border-surface-variant/25 bg-surface-container-lowest shadow-sm'
    : 'border-dashed border-surface-variant/40 bg-surface-container-low/60';

  return (
    <article
      className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${cardStyle}`}
    >
      <EventPhoto event={event} variant="card" />

      <div className="flex flex-col gap-4 p-4">
        <div
          className={`min-w-0 space-y-2 transition-opacity duration-200 ${isActive ? '' : 'opacity-75'}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="wrap-break-word text-base font-bold text-on-surface">{event.name}</h2>
            <EventStatusBadge status={event.status} />
          </div>
          <EventSchedule event={event} showOrderCount />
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
                {M.edit}
              </Button>
              <Button
                size="sm"
                variant={isActive ? 'dangerGhost' : 'soft'}
                icon={Power}
                disabled={isBusy}
                onClick={() => onToggleStatus(event)}
              >
                {isActive ? M.close : M.reopen}
              </Button>
              <Button
                size="sm"
                variant="dangerGhost"
                icon={Trash2}
                disabled={isBusy}
                onClick={() => onDelete(event)}
              >
                {M.remove}
              </Button>
            </div>
          )}

          <Link
            to={`${EVENTS_PATH}/${event.id}`}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary/25 bg-primary/10 px-4 py-2 text-xs font-bold text-primary transition-all hover:bg-primary/15 active:scale-[0.99] sm:ml-auto sm:w-auto"
          >
            <span>{M.viewDetail}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
