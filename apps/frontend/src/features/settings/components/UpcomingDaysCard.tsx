import { CalendarDays } from 'lucide-react';

import type { DaySchedule } from '../settings.types';
import { formatShortDate, formatWindow } from '../settings.utils';
import { SettingsSection } from './SettingsSection';
import { SETTINGS_MESSAGES } from '../settings.constants';

const M = SETTINGS_MESSAGES.upcoming;

interface UpcomingDaysCardProps {
  days: DaySchedule[];
}

/** Read-only preview of the resolved schedule: exactly what the bot applies. */
export function UpcomingDaysCard({ days }: Readonly<UpcomingDaysCardProps>) {
  return (
    <SettingsSection icon={CalendarDays} title={M.title} description={M.description}>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {days.map((day, index) => (
          <li
            key={day.date}
            className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm ${
              day.isOpen
                ? 'border-surface-variant/25 bg-surface-container-lowest'
                : 'border-dashed border-surface-variant/40 bg-surface-container-low/60'
            }`}
          >
            {/* The badge stays with the date and wraps under it when space runs out; the hours
                never break across lines. */}
            <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-on-surface">
                {index === 0 ? M.today : formatShortDate(day.date)}
              </span>
              {day.source === 'exception' && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                  {M.special}
                </span>
              )}
            </span>
            <span
              className={`shrink-0 whitespace-nowrap tabular-nums ${
                day.isOpen ? 'text-on-surface' : 'text-on-surface-variant'
              }`}
            >
              {formatWindow(day.isOpen, day.opensAt, day.closesAt)}
            </span>
          </li>
        ))}
      </ul>
    </SettingsSection>
  );
}
