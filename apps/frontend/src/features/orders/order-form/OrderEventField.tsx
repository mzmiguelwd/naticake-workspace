import type { EventItem } from '../../events/events.types';
import { ORDER_FORM_MESSAGES } from './order-form.constants';
import { FormSelect } from '../../../components/ui/FormSelect';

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
      <FormSelect
        id="checkout-event"
        aria-label={ORDER_FORM_MESSAGES.event.label}
        value={selectedEventId}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{ORDER_FORM_MESSAGES.event.none}</option>
        {showFallback && <option value={fallbackOption.id}>{fallbackOption.label}</option>}
        {events.map((item) => (
          <option key={item.id} value={item.id}>
            {item.location ? `${item.name} · ${item.location}` : item.name}
          </option>
        ))}
      </FormSelect>
      {error && <p className="mt-1 text-xs font-medium text-error">{error}</p>}
    </div>
  );
}
