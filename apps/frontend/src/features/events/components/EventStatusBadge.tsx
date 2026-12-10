import { EVENTS_MESSAGES } from '../events.constants';
import type { EventStatus } from '../events.types';

/** "Activo" or "Cerrado" pill. */
export function EventStatusBadge({ status }: Readonly<{ status: EventStatus }>) {
  const isActive = status === 'ACTIVE';
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
        isActive
          ? 'border border-tertiary/20 bg-tertiary/10 text-tertiary'
          : 'border border-surface-variant/40 bg-surface-variant/20 text-on-surface-variant'
      }`}
    >
      {isActive ? EVENTS_MESSAGES.card.active : EVENTS_MESSAGES.card.closed}
    </span>
  );
}
