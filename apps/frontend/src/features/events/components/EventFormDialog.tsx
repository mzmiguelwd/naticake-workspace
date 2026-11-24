import { useState, type SubmitEvent } from 'react';

import { AppDialog } from '../../../components/ui/AppDialog';
import { ApiError } from '../../../lib/http';
import type { CreateEventInput, EventItem, EventStatus } from '../events.types';

interface EventFormDialogProps {
  event: EventItem | null;
  onSave: (payload: CreateEventInput) => Promise<void>;
  onClose: () => void;
}

function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function defaultRange(): { startsAt: string; endsAt: string } {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  const end = new Date(start.getTime() + 8 * 60 * 60_000);
  return {
    startsAt: toDateTimeLocal(start.toISOString()),
    endsAt: toDateTimeLocal(end.toISOString()),
  };
}

const INPUT_CLASS =
  'w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface shadow-sm focus:border-primary focus:outline-none';

export function EventFormDialog({ event, onSave, onClose }: Readonly<EventFormDialogProps>) {
  const defaults = defaultRange();

  const [name, setName] = useState(event?.name ?? '');
  const [location, setLocation] = useState(event?.location ?? '');
  const [notes, setNotes] = useState(event?.notes ?? '');
  const [startsAt, setStartsAt] = useState(
    event ? toDateTimeLocal(event.startsAt) : defaults.startsAt,
  );
  const [endsAt, setEndsAt] = useState(event ? toDateTimeLocal(event.endsAt) : defaults.endsAt);
  const [status, setStatus] = useState<EventStatus>(event?.status ?? 'ACTIVE');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const defaultSubmitLabel = event ? 'Guardar cambios' : 'Crear evento';
  const submitLabel = submitting ? 'Guardando…' : defaultSubmitLabel;

  const handleSubmit = async (submitEvent: SubmitEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }

    if (location.trim().length < 2) {
      setError('La ubicación debe tener al menos 2 caracteres.');
      return;
    }

    if (!startsAt || !endsAt || new Date(endsAt) <= new Date(startsAt)) {
      setError('La fecha de finalización debe ser posterior a la fecha de inicio.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        name: name.trim(),
        location: location.trim() || null,
        notes: notes.trim() || null,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        status,
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        const detail = err.fieldErrors.map(({ message }) => message).join(' ');
        setError(detail || err.message);
      } else {
        setError('No se pudo guardar el evento.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppDialog title={event ? 'Editar evento' : 'Nuevo evento o feria'} size="lg" onClose={onClose}>
      <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div>
          <label
            htmlFor="event-name"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Nombre <span className="text-error">*</span>
          </label>
          <input
            id="event-name"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Feria Emprendedores Jardín Plaza"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="event-location"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Ubicación <span className="text-error">*</span>
          </label>
          <input
            id="event-location"
            type="text"
            maxLength={200}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Ej. Plazoleta principal, Stand 14"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="event-starts-at"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
            >
              Inicio <span className="text-error">*</span>
            </label>
            <input
              id="event-starts-at"
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="event-ends-at"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
            >
              Fin <span className="text-error">*</span>
            </label>
            <input
              id="event-ends-at"
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="event-notes"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Notas
          </label>
          <textarea
            id="event-notes"
            rows={2}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Observaciones logísticas, horario de montaje, etc."
            className={`${INPUT_CLASS} resize-none`}
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3.5 py-2.5">
          <div>
            <p className="text-sm font-medium text-on-surface">Evento activo</p>
            <p className="text-xs text-on-surface-variant">
              Disponible para seleccionar al registrar ventas en Caja
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={status === 'ACTIVE'}
            aria-label="Evento activo"
            onClick={() => setStatus((current) => (current === 'ACTIVE' ? 'CLOSED' : 'ACTIVE'))}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 ${
              status === 'ACTIVE' ? 'bg-primary' : 'bg-on-surface-variant/35'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                status === 'ACTIVE' ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-error">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-surface-variant/40 px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-variant/20 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-on-primary shadow-sm hover:opacity-90 disabled:opacity-60"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </AppDialog>
  );
}
