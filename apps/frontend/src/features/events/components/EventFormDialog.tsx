import { useRef, useState, type ChangeEvent, type SubmitEvent } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { ApiError } from '../../../lib/http';
import type { CreateEventInput, EventItem, EventStatus } from '../events.types';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

interface EventFormDialogProps {
  event: EventItem | null;
  onSave: (payload: CreateEventInput) => Promise<void>;
  onClose: () => void;
}

interface EventImageFieldProps {
  previewUrl: string | null;
  disabled: boolean;
  onSelectDataUrl: (dataUrl: string) => void;
  onRemove: () => void;
  onError: (message: string) => void;
}

function EventImageField({
  previewUrl,
  disabled,
  onSelectDataUrl,
  onRemove,
  onError,
}: Readonly<EventImageFieldProps>) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      onError('Solo se permiten imágenes JPG, PNG o WebP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      onError('La imagen debe pesar máximo 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onSelectDataUrl(reader.result);
    };
    reader.onerror = () => onError('No se pudo leer la imagen seleccionada.');
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
        Foto del stand / feria (opcional)
      </span>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={handleFileChange}
        className="hidden"
      />

      {previewUrl ? (
        <div className="relative overflow-hidden rounded-xl border border-surface-variant/30 bg-surface-variant/10">
          <img
            src={previewUrl}
            alt="Vista previa del evento"
            className="h-44 w-full object-cover"
          />
          <div className="absolute right-2 top-2 flex gap-1.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="rounded-lg bg-surface/90 px-2.5 py-1.5 text-xs font-bold text-on-surface shadow-sm backdrop-blur-sm hover:bg-surface"
            >
              Cambiar
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={onRemove}
              aria-label="Quitar imagen"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface/90 text-error shadow-sm backdrop-blur-sm hover:bg-surface"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-surface-variant/50 bg-surface-container-lowest px-4 py-5 text-xs text-on-surface-variant transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-50"
        >
          <ImagePlus className="h-5 w-5" aria-hidden="true" />
          <span className="font-semibold">Subir foto del stand</span>
          <span className="text-[11px] opacity-75">JPG, PNG o WebP · Máximo 2 MB</span>
        </button>
      )}
    </div>
  );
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

function validateEventFields(params: {
  name: string;
  location: string;
  startsAt: string;
  endsAt: string;
}): string | null {
  if (params.name.trim().length < 2) return 'El nombre debe tener al menos 2 caracteres.';
  if (params.location.trim().length < 2) return 'La ubicación debe tener al menos 2 caracteres.';
  if (!params.startsAt || !params.endsAt || new Date(params.endsAt) <= new Date(params.startsAt)) {
    return 'La fecha de finalización debe ser posterior a la fecha de inicio.';
  }
  return null;
}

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
  const [imageDraft, setImageDraft] = useState<string | null | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewUrl = imageDraft === undefined ? (event?.imageUrl ?? null) : imageDraft;

  const handleSubmit = async (submitEvent: SubmitEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    setError(null);

    const validationError = validateEventFields({ name, location, startsAt, endsAt });
    if (validationError) {
      setError(validationError);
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
        ...(imageDraft !== undefined ? { image: imageDraft } : {}),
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
    <Dialog title={event ? 'Editar evento' : 'Nuevo evento o feria'} size="lg" onClose={onClose}>
      <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <EventImageField
          previewUrl={previewUrl}
          disabled={submitting}
          onSelectDataUrl={(dataUrl) => {
            setError(null);
            setImageDraft(dataUrl);
          }}
          onRemove={() => setImageDraft(null)}
          onError={setError}
        />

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
            className={FORM_CONTROL_CLASS}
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
            className={FORM_CONTROL_CLASS}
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
              className={FORM_CONTROL_CLASS}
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
              className={FORM_CONTROL_CLASS}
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
            className={`${FORM_CONTROL_CLASS} resize-none`}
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

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" isLoading={submitting} loadingText="Guardando…">
            {event ? 'Guardar cambios' : 'Crear evento'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
