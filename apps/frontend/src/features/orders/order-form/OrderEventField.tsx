import { FORM_CONTROL_CLASS } from '../../../components/ui/FormField';
import type { EventItem } from '../../events/events.types';
import { ORDER_FORM_MESSAGES } from './order-form.constants';

interface OrderEventFieldProps {
  events: EventItem[];
  selectedEventId: string;
  onChange: (eventId: string) => void;
  error?: string;
  /** The order's event when it is no longer active, so editing keeps it selectable. */
  fallbackOption?: { id: string; label: string };
}

export function OrderEventField({
  events,
  selectedEventId,
  onChange,
  error,
  fallbackOption,
}: Readonly<OrderEventFieldProps>) {
  if (events.length === 0 && !fallbackOption) return null;
  const showFallback = fallbackOption && !events.some((item) => item.id === fallbackOption.id);

  return (
    <div>
      <select
        id="checkout-event"
        aria-label={ORDER_FORM_MESSAGES.event.label}
        value={selectedEventId}
        onChange={(event) => onChange(event.target.value)}
        className={FORM_CONTROL_CLASS}
      >
        <option value="">{ORDER_FORM_MESSAGES.event.none}</option>
        {showFallback && <option value={fallbackOption.id}>{fallbackOption.label}</option>}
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
