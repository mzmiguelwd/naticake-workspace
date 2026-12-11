import { useState, type ReactNode } from 'react';

import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { toApiError } from '../../../lib/api-error';
import { EVENTS_MESSAGES } from '../events.constants';
import type { EventItem } from '../events.types';
import { HTTP_STATUS } from '../../../lib/http-status';

const M = EVENTS_MESSAGES.delete;

interface DeleteEventDialogProps {
  event: EventItem;
  onDelete: (id: string) => Promise<void>;
  onCloseEvent: (event: EventItem) => Promise<void>;
  onClose: () => void;
}

function getDescription(event: EventItem, blocked: boolean): ReactNode {
  if (!blocked) {
    return (
      <>
        {M.question.before} <strong className="font-bold text-on-surface">{event.name}</strong>
        {M.question.after}
      </>
    );
  }

  return event.status === 'ACTIVE' ? (
    <>
      <strong className="font-bold text-on-surface">{event.name}</strong>
      {M.blockedActive}
    </>
  ) : (
    <>
      <strong className="font-bold text-on-surface">{event.name}</strong>
      {M.blockedClosed}
    </>
  );
}

/**
 * Deletes an event without orders. One with orders is kept for the history: if it is active, the
 * dialog offers to close it instead.
 */
export function DeleteEventDialog({
  event,
  onDelete,
  onCloseEvent,
  onClose,
}: Readonly<DeleteEventDialogProps>) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(() => event._count.orders > 0);

  const isBlockedActive = blocked && event.status === 'ACTIVE';
  const isInfoOnly = blocked && !isBlockedActive;

  let confirmLabel: string = M.confirm;
  if (isBlockedActive) confirmLabel = M.closeEvent;
  if (isInfoOnly) confirmLabel = M.understood;

  async function handleConfirm() {
    if (isInfoOnly) {
      onClose();
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      if (isBlockedActive) {
        await onCloseEvent(event);
      } else {
        await onDelete(event.id);
      }
      onClose();
    } catch (err) {
      const apiError = toApiError(err, isBlockedActive ? M.closeFailed : M.deleteFailed);

      if (!blocked && apiError.status === HTTP_STATUS.conflict) {
        setBlocked(true);
        return;
      }

      setError(apiError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ConfirmDialog
      title={blocked ? M.blockedTitle : M.title}
      description={getDescription(event, blocked)}
      confirmLabel={confirmLabel}
      variant={isInfoOnly ? 'primary' : 'danger'}
      isConfirming={isSubmitting}
      error={error}
      onConfirm={() => void handleConfirm()}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
    />
  );
}
