import { FORM_CONTROL_CLASS } from '../../../../components/ui/FormField';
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
    <div>
      <select
        id="checkout-event"
        aria-label="Evento o feria"
        value={selectedEventId}
        onChange={(event) => onChange(event.target.value)}
        className={FORM_CONTROL_CLASS}
      >
        <option value="">Sin evento (venta general)</option>
        {events.map((item) => (
          <option key={item.id} value={item.id}>
            {item.location ? `${item.name} · ${item.location}` : item.name}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs font-medium text-error">{error}</p>}
    </div>
  );
}
