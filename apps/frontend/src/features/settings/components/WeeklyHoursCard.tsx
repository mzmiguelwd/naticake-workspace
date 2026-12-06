import { useState } from 'react';
import { Clock, Save } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../hooks/useRequest';
import type { WeeklyHours } from '../settings.types';
import { isValidRange, WEEK_DISPLAY_ORDER, WEEKDAY_NAMES } from '../settings.utils';
import { SettingsSection } from './SettingsSection';
import { Switch } from './Switch';

interface WeeklyHoursCardProps {
  weeklyHours: WeeklyHours[];
  onSave: (days: WeeklyHours[]) => Promise<void>;
}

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
      setError(toApiError(err, 'No se pudo guardar el horario.').message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsSection
      icon={Clock}
      title="Horario semanal"
      description="El horario base de cada día. El bot solo agenda pedidos dentro de estas horas."
    >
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
                  label={`${name}: abierto`}
                  disabled={saving}
                  onChange={(isOpen) => updateDay(weekday, { isOpen })}
                />
                <span className="w-24 text-sm font-semibold text-on-surface">{name}</span>
                {!day.isOpen && (
                  <span className="rounded-full bg-on-surface-variant/10 px-2 py-0.5 text-xs font-medium text-on-surface-variant">
                    Cerrado
                  </span>
                )}
              </div>

              <div
                className={`flex items-center gap-2 ${day.isOpen ? '' : 'opacity-50'}`}
                aria-hidden={!day.isOpen || undefined}
              >
                <label className="sr-only" htmlFor={`opens-${weekday}`}>
                  {name}: hora de apertura
                </label>
                <input
                  id={`opens-${weekday}`}
                  type="time"
                  step={900}
                  value={day.opensAt}
                  disabled={saving || !day.isOpen}
                  aria-invalid={invalid}
                  onChange={(event) => updateDay(weekday, { opensAt: event.target.value })}
                  className={`${FORM_CONTROL_CLASS} date-time-control w-32`}
                />
                <span className="text-sm text-on-surface-variant">a</span>
                <label className="sr-only" htmlFor={`closes-${weekday}`}>
                  {name}: hora de cierre
                </label>
                <input
                  id={`closes-${weekday}`}
                  type="time"
                  step={900}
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
          message={`La hora de cierre debe ser posterior a la de apertura (${invalidDays
            .map((day) => WEEKDAY_NAMES[day.weekday])
            .join(', ')}).`}
        />
      )}
      {error && <InlineAlert className="mt-3" message={error} />}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        {isDirty && (
          <Button variant="secondary" disabled={saving} onClick={() => setDays(weeklyHours)}>
            Descartar cambios
          </Button>
        )}
        <Button
          icon={Save}
          isLoading={saving}
          loadingText="Guardando…"
          disabled={!isDirty || invalidDays.length > 0}
          onClick={() => void handleSave()}
        >
          Guardar horario
        </Button>
      </div>
    </SettingsSection>
  );
}
