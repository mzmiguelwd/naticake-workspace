import { FORM_CONTROL_CLASS, FormField } from '../../../../components/ui/FormField';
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
    <FormField id="checkout-event" label="Evento / Feria" error={error}>
      {(aria) => (
        <select
          id="checkout-event"
          {...aria}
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
      )}
    </FormField>
  );
}
