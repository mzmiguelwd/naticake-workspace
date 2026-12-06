import { useState } from 'react';
import { CalendarClock, CalendarX2, Plus, Trash2 } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../hooks/useRequest';
import type { HoursException, UpsertExceptionInput } from '../settings.types';
import { formatLongDate, formatWindow, isValidRange, todayInBusinessZone } from '../settings.utils';
import { SettingsSection } from './SettingsSection';
import { Switch } from './Switch';

interface ExceptionsCardProps {
  exceptions: HoursException[];
  onSave: (date: string, input: UpsertExceptionInput) => Promise<void>;
  onRemove: (date: string) => Promise<void>;
}

interface ExceptionForm {
  date: string;
  isOpen: boolean;
  opensAt: string;
  closesAt: string;
  note: string;
}

const EMPTY_FORM: ExceptionForm = {
  date: '',
  isOpen: false,
  opensAt: '12:00',
  closesAt: '18:00',
  note: '',
};

const NOTE_MAX = 120;

export function ExceptionsCard({ exceptions, onSave, onRemove }: Readonly<ExceptionsCardProps>) {
  const [form, setForm] = useState<ExceptionForm>(EMPTY_FORM);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removingDate, setRemovingDate] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const today = todayInBusinessZone();
  const rangeInvalid = form.isOpen && !isValidRange(form.opensAt, form.closesAt);
  const canSubmit = form.date !== '' && form.date >= today && !rangeInvalid;
  const isReplacing = exceptions.some((item) => item.date === form.date);

  // iOS shows an empty date input with no placeholder, so the hint carries the guidance.
  let dateHint = 'Toca el campo para elegir el día.';
  if (form.date) {
    dateHint = isReplacing
      ? `${formatLongDate(form.date)}. Ya tiene un horario especial: se reemplazará.`
      : formatLongDate(form.date);
  }

  const setField = <K extends keyof ExceptionForm>(key: K, value: ExceptionForm[K]) => {
    setError(null);
    setForm((current) => ({ ...current, [key]: value }));
  };

  const startEdit = (item: HoursException) => {
    setError(null);
    setForm({
      date: item.date,
      isOpen: item.isOpen,
      opensAt: item.opensAt ?? EMPTY_FORM.opensAt,
      closesAt: item.closesAt ?? EMPTY_FORM.closesAt,
      note: item.note ?? '',
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setForm(EMPTY_FORM);
    setIsFormOpen(false);
    setError(null);
  };

  const handleSubmit = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(form.date, {
        isOpen: form.isOpen,
        opensAt: form.isOpen ? form.opensAt : null,
        closesAt: form.isOpen ? form.closesAt : null,
        note: form.note.trim() || null,
      });
      closeForm();
    } catch (err) {
      setError(toApiError(err, 'No se pudo guardar el horario especial.').message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (date: string) => {
    setRemovingDate(date);
    setError(null);
    try {
      await onRemove(date);
    } catch (err) {
      setError(toApiError(err, 'No se pudo eliminar el horario especial.').message);
    } finally {
      setRemovingDate(null);
    }
  };

  return (
    <SettingsSection
      icon={CalendarClock}
      title="Horarios especiales"
      description="Cierra un día puntual o abre con horario extendido. Tiene prioridad sobre el horario semanal."
    >
      {exceptions.length === 0 && !isFormOpen && (
        <p className="rounded-xl border border-dashed border-surface-variant/40 px-4 py-6 text-center text-sm text-on-surface-variant">
          No hay horarios especiales programados.
        </p>
      )}

      {exceptions.length > 0 && (
        <ul className="space-y-2">
          {exceptions.map((item) => (
            <li
              key={item.date}
              className="flex flex-col gap-2 rounded-xl border border-surface-variant/25 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-on-surface">{formatLongDate(item.date)}</p>
                <p className={`text-sm ${item.isOpen ? 'text-primary' : 'text-error'} font-medium`}>
                  {formatWindow(item.isOpen, item.opensAt, item.closesAt)}
                </p>
                {item.note && <p className="text-xs text-on-surface-variant">{item.note}</p>}
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={saving || removingDate !== null}
                  onClick={() => startEdit(item)}
                >
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="dangerGhost"
                  icon={Trash2}
                  isLoading={removingDate === item.date}
                  loadingText="Eliminando…"
                  disabled={saving || (removingDate !== null && removingDate !== item.date)}
                  onClick={() => void handleRemove(item.date)}
                >
                  Eliminar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {isFormOpen ? (
        <div className="mt-4 space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
          <FormField id="exception-date" label="Fecha" hint={dateHint}>
            {(aria) => (
              <input
                id="exception-date"
                type="date"
                min={today}
                value={form.date}
                disabled={saving}
                onChange={(event) => setField('date', event.target.value)}
                className={`${FORM_CONTROL_CLASS} date-time-control`}
                {...aria}
              />
            )}
          </FormField>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3.5 py-2.5">
            <div>
              <p className="text-sm font-medium text-on-surface">
                {form.isOpen ? 'Abierto con horario especial' : 'Cerrado todo el día'}
              </p>
              <p className="text-xs text-on-surface-variant">
                {form.isOpen
                  ? 'Define la hora de apertura y cierre de ese día.'
                  : 'El bot no agendará pedidos para esta fecha.'}
              </p>
            </div>
            <Switch
              checked={form.isOpen}
              label="Abierto ese día"
              disabled={saving}
              onChange={(isOpen) => setField('isOpen', isOpen)}
            />
          </div>

          {form.isOpen && (
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
              <FormField id="exception-opens" label="Abre">
                {(aria) => (
                  <input
                    id="exception-opens"
                    type="time"
                    step={900}
                    value={form.opensAt}
                    disabled={saving}
                    onChange={(event) => setField('opensAt', event.target.value)}
                    className={`${FORM_CONTROL_CLASS} date-time-control`}
                    {...aria}
                  />
                )}
              </FormField>
              <FormField
                id="exception-closes"
                label="Cierra"
                error={rangeInvalid ? 'Debe ser posterior a la apertura.' : undefined}
              >
                {(aria) => (
                  <input
                    id="exception-closes"
                    type="time"
                    step={900}
                    value={form.closesAt}
                    disabled={saving}
                    onChange={(event) => setField('closesAt', event.target.value)}
                    className={`${FORM_CONTROL_CLASS} date-time-control`}
                    {...aria}
                  />
                )}
              </FormField>
            </div>
          )}

          <FormField
            id="exception-note"
            label="Nota (opcional)"
            hint="Ej.: Festivo, Feria navideña."
          >
            {(aria) => (
              <input
                id="exception-note"
                type="text"
                maxLength={NOTE_MAX}
                value={form.note}
                disabled={saving}
                onChange={(event) => setField('note', event.target.value)}
                className={FORM_CONTROL_CLASS}
                {...aria}
              />
            )}
          </FormField>

          {error && <InlineAlert message={error} />}

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" disabled={saving} onClick={closeForm}>
              Cancelar
            </Button>
            <Button
              icon={form.isOpen ? CalendarClock : CalendarX2}
              isLoading={saving}
              loadingText="Guardando…"
              disabled={!canSubmit}
              onClick={() => void handleSubmit()}
            >
              Guardar horario especial
            </Button>
          </div>
        </div>
      ) : (
        <>
          {error && <InlineAlert className="mt-3" message={error} />}
          <div className="mt-4 flex justify-end">
            <Button variant="soft" icon={Plus} onClick={() => setIsFormOpen(true)}>
              Agregar horario especial
            </Button>
          </div>
        </>
      )}
    </SettingsSection>
  );
}
