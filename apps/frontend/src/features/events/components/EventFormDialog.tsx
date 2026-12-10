import { type SubmitEvent, useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { ApiError } from '../../../lib/http';
import { formatLocalDateTimeInput } from '../../../utils/date';
import { EVENT_LIMITS, EVENTS_MESSAGES } from '../events.constants';
import type { CreateEventInput, EventItem, EventStatus } from '../events.types';
import {
  buildEventPayload,
  defaultEventRange,
  endAfterStart,
  validateEventFields,
} from '../events.utils';
import { EventImageField } from './EventImageField';

const M = EVENTS_MESSAGES.form;

interface EventFormDialogProps {
  event: EventItem | null;
  onSave: (payload: CreateEventInput) => Promise<void>;
  onClose: () => void;
}

/** Create or edit an event: name, place, dates, notes, photo and whether caja offers it. */
export function EventFormDialog({ event, onSave, onClose }: Readonly<EventFormDialogProps>) {
  const isEditing = event !== null;
  const [name, setName] = useState(event?.name ?? '');
  const [location, setLocation] = useState(event?.location ?? '');
  const [notes, setNotes] = useState(event?.notes ?? '');
  const [startsAt, setStartsAt] = useState(() =>
    event ? formatLocalDateTimeInput(new Date(event.startsAt)) : defaultEventRange().startsAt,
  );
  const [endsAt, setEndsAt] = useState(() =>
    event ? formatLocalDateTimeInput(new Date(event.endsAt)) : defaultEventRange().endsAt,
  );
  const [status, setStatus] = useState<EventStatus>(event?.status ?? 'ACTIVE');
  const [imageDraft, setImageDraft] = useState<string | null | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewUrl = imageDraft === undefined ? (event?.imageUrl ?? null) : imageDraft;

  const handleStartChange = (nextStart: string) => {
    setStartsAt(nextStart);
    setEndsAt((current) => endAfterStart(nextStart, current));
  };

  const handleSubmit = async (submitEvent: SubmitEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    setError(null);

    const values = { name, location, notes, startsAt, endsAt, status };
    const validationError = validateEventFields(values);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSave(buildEventPayload(values, imageDraft));
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        const detail = err.fieldErrors.map(({ message }) => message).join(' ');
        setError(detail || err.message);
      } else {
        setError(M.saveFailed);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) onClose();
  };

  return (
    <Dialog title={isEditing ? M.editTitle : M.createTitle} size="lg" onClose={handleClose}>
      <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <FormField id="event-name" label={M.name}>
          {(aria) => (
            <input
              id="event-name"
              type="text"
              maxLength={EVENT_LIMITS.nameMax}
              disabled={submitting}
              {...aria}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={M.namePlaceholder}
              className={`${FORM_CONTROL_CLASS} text-base`}
            />
          )}
        </FormField>

        <FormField id="event-location" label={M.location}>
          {(aria) => (
            <input
              id="event-location"
              type="text"
              maxLength={EVENT_LIMITS.locationMax}
              disabled={submitting}
              {...aria}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={M.locationPlaceholder}
              className={`${FORM_CONTROL_CLASS} text-base`}
            />
          )}
        </FormField>

        <div className="min-w-0 space-y-3">
          <FormField id="event-starts-at" label={M.startsAt}>
            {(aria) => (
              <input
                id="event-starts-at"
                type="datetime-local"
                disabled={submitting}
                {...aria}
                value={startsAt}
                onChange={(e) => handleStartChange(e.target.value)}
                className={`${FORM_CONTROL_CLASS} block w-full min-w-0 max-w-full appearance-none text-base`}
              />
            )}
          </FormField>

          <FormField id="event-ends-at" label={M.endsAt}>
            {(aria) => (
              <input
                id="event-ends-at"
                type="datetime-local"
                min={startsAt || undefined}
                disabled={submitting}
                {...aria}
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className={`${FORM_CONTROL_CLASS} block w-full min-w-0 max-w-full appearance-none text-base`}
              />
            )}
          </FormField>
        </div>

        <FormField id="event-notes" label={M.notes}>
          {(aria) => (
            <textarea
              id="event-notes"
              rows={2}
              maxLength={EVENT_LIMITS.notesMax}
              disabled={submitting}
              {...aria}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={M.notesPlaceholder}
              className={`${FORM_CONTROL_CLASS} resize-none text-base`}
            />
          )}
        </FormField>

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

        <div className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3.5 py-2.5">
          <div>
            <p className="text-sm font-medium text-on-surface">{M.active}</p>
            <p className="text-xs text-on-surface-variant">{M.activeHint}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={status === 'ACTIVE'}
            aria-label={M.active}
            disabled={submitting}
            onClick={() => setStatus((current) => (current === 'ACTIVE' ? 'CLOSED' : 'ACTIVE'))}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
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
          <Button type="button" variant="secondary" onClick={handleClose} disabled={submitting}>
            {M.cancel}
          </Button>
          <Button type="submit" isLoading={submitting} loadingText={M.saving}>
            {isEditing ? M.save : M.create}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
