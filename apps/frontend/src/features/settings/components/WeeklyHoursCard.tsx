import { useState } from 'react';
import { Clock, Save } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../hooks/useRequest';
import type { WeeklyHours } from '../settings.types';
import {
  SETTINGS_MESSAGES,
  TIME_STEP_SECONDS,
  WEEK_DISPLAY_ORDER,
  WEEKDAY_NAMES,
} from '../settings.constants';
import { isValidRange } from '../settings.utils';

const M = SETTINGS_MESSAGES.weekly;
const S = SETTINGS_MESSAGES;
import { SettingsSection } from './SettingsSection';
import { Switch } from '../../../components/ui/Switch';

interface WeeklyHoursCardProps {
  weeklyHours: WeeklyHours[];
  onSave: (days: WeeklyHours[]) => Promise<void>;
}

/** The opening hours of each weekday; a day off has no hours. */
export function WeeklyHoursCard({ weeklyHours, onSave }: Readonly<WeeklyHoursCardProps>) {
  const [days, setDays] = useState<WeeklyHours[]>(weeklyHours);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDirty = JSON.stringify(days) !== JSON.stringify(weeklyHours);
  const invalidDays = days.filter((day) => !isValidRange(day.opensAt, day.closesAt));

  const updateDay = (weekday: number, changes: Partial<WeeklyHours>) => {
    setError(null);
    setDays((current) =>
      current.map((day) => (day.weekday === weekday ? { ...day, ...changes } : day)),
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(days);
    } catch (err) {
      setError(toApiError(err, M.saveFailed).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsSection icon={Clock} title={M.title} description={M.description}>
      <ul className="divide-y divide-surface-variant/20">
        {WEEK_DISPLAY_ORDER.map((weekday) => {
          const day = days.find((item) => item.weekday === weekday);
          if (!day) return null;
          const name = WEEKDAY_NAMES[weekday];
          const invalid = !isValidRange(day.opensAt, day.closesAt);

          return (
            <li
              key={weekday}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <Switch
                  checked={day.isOpen}
                  label={M.openLabel(name)}
                  disabled={saving}
                  onChange={(isOpen) => updateDay(weekday, { isOpen })}
                />
                <span className="w-24 text-sm font-semibold text-on-surface">{name}</span>
                {!day.isOpen && (
                  <span className="rounded-full bg-on-surface-variant/10 px-2 py-0.5 text-xs font-medium text-on-surface-variant">
                    {S.closed}
                  </span>
                )}
              </div>

              <div
                className={`flex items-center gap-2 ${day.isOpen ? '' : 'opacity-50'}`}
                aria-hidden={!day.isOpen || undefined}
              >
                <label className="sr-only" htmlFor={`opens-${weekday}`}>
                  {M.opensLabel(name)}
                </label>
                <input
                  id={`opens-${weekday}`}
                  type="time"
                  step={TIME_STEP_SECONDS}
                  value={day.opensAt}
                  disabled={saving || !day.isOpen}
                  aria-invalid={invalid}
                  onChange={(event) => updateDay(weekday, { opensAt: event.target.value })}
                  className={`${FORM_CONTROL_CLASS} date-time-control w-32`}
                />
                <span className="text-sm text-on-surface-variant">{M.to}</span>
                <label className="sr-only" htmlFor={`closes-${weekday}`}>
                  {M.closesLabel(name)}
                </label>
                <input
                  id={`closes-${weekday}`}
                  type="time"
                  step={TIME_STEP_SECONDS}
                  value={day.closesAt}
                  disabled={saving || !day.isOpen}
                  aria-invalid={invalid}
                  onChange={(event) => updateDay(weekday, { closesAt: event.target.value })}
                  className={`${FORM_CONTROL_CLASS} date-time-control w-32`}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {invalidDays.length > 0 && (
        <InlineAlert
          className="mt-3"
          message={M.invalidRange(invalidDays.map((day) => WEEKDAY_NAMES[day.weekday]).join(', '))}
        />
      )}
      {error && <InlineAlert className="mt-3" message={error} />}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        {isDirty && (
          <Button variant="secondary" disabled={saving} onClick={() => setDays(weeklyHours)}>
            {M.discard}
          </Button>
        )}
        <Button
          icon={Save}
          isLoading={saving}
          loadingText={S.saving}
          disabled={!isDirty || invalidDays.length > 0}
          onClick={() => void handleSave()}
        >
          {M.save}
        </Button>
      </div>
    </SettingsSection>
  );
}
