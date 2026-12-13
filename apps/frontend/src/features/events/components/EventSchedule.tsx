import { CalendarDays, MapPin, ReceiptText } from 'lucide-react';

import { EVENTS_MESSAGES } from '../events.constants';
import type { EventItem } from '../events.types';
import { formatEventDate } from '../events.utils';

const M = EVENTS_MESSAGES.card;

interface EventScheduleProps {
  event: Pick<EventItem, 'startsAt' | 'endsAt' | 'location' | 'notes' | '_count'>;
  showOrderCount?: boolean;
}

/** Start, end, location, how many orders (on cards) and the notes. */
export function EventSchedule({ event, showOrderCount = false }: Readonly<EventScheduleProps>) {
  return (
    <>
      <div className="flex flex-col gap-1.5 text-xs text-on-surface-variant">
        <div className="flex items-start gap-1.5">
          <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <div className="flex flex-col">
            <span>
              <strong className="font-semibold text-on-surface">{M.start}</strong>{' '}
              {formatEventDate(event.startsAt)}
            </span>
            <span>
              <strong className="font-semibold text-on-surface">{M.end}</strong>{' '}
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

        {showOrderCount && (
          <span className="flex items-center gap-1.5 tabular-nums">
            <ReceiptText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{M.ordersCount(event._count.orders)}</span>
          </span>
        )}
      </div>

      {event.notes && (
        <p className="wrap-break-word text-xs text-on-surface-variant/80">{event.notes}</p>
      )}
    </>
  );
}
