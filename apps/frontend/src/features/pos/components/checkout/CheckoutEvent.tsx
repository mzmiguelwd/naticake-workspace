import { CalendarDays } from 'lucide-react';

import type { EventItem } from '../../../events/events.types';

interface CheckoutEventProps {
  events: EventItem[];
  selectedEventId: string;
  onChange: (eventId: string) => void;
  error?: string;
}

export function CheckoutEvent({
  events,
  selectedEventId,
  onChange,
  error,
}: Readonly<CheckoutEventProps>) {
  if (events.length === 0) return null;

  return (
    <div className="space-y-2">
      <label
        htmlFor="checkout-event"
        className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-on-surface-variant"
      >
        <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        Evento / Feria
      </label>

      <select
        id="checkout-event"
        value={selectedEventId}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-sm font-medium text-on-surface shadow-sm focus:border-primary focus:outline-none"
      >
        <option value="">Sin evento (venta general)</option>
        {events.map((item) => (
          <option key={item.id} value={item.id}>
            {item.location ? `${item.name} · ${item.location}` : item.name}
          </option>
        ))}
      </select>

      {error && (
        <p role="alert" className="text-xs font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
}
