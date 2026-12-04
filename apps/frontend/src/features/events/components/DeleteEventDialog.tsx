import { useState, type ReactNode } from 'react';

import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { toApiError } from '../../../hooks/useRequest';
import type { EventItem } from '../events.types';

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
        ¿Eliminar permanentemente{' '}
        <strong className="font-bold text-on-surface">{event.name}</strong>? Esta acción solo es
        posible si no tiene pedidos asociados y no se puede deshacer.
      </>
    );
  }

  return event.status === 'ACTIVE' ? (
    <>
      <strong className="font-bold text-on-surface">{event.name}</strong> ya tiene pedidos asociados
      y no se puede eliminar. ¿Deseas cerrarlo para que deje de aparecer en caja?
    </>
  ) : (
    <>
      <strong className="font-bold text-on-surface">{event.name}</strong> ya tiene pedidos asociados
      y debe conservarse en el historial. El evento ya se encuentra cerrado.
    </>
  );
}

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

  let confirmLabel = 'Eliminar';
  if (isBlockedActive) confirmLabel = 'Cerrar evento';
  if (isInfoOnly) confirmLabel = 'Entendido';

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
      const apiError = toApiError(
        err,
        isBlockedActive ? 'No se pudo cerrar el evento.' : 'No se pudo eliminar el evento.',
      );

      if (!blocked && apiError.status === 409) {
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
      title={blocked ? 'No se puede eliminar' : 'Eliminar evento'}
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
