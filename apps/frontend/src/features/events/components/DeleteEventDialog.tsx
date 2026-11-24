import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

import { AppDialog } from '../../../components/ui/AppDialog';
import { ApiError } from '../../../lib/http';
import type { EventItem } from '../events.types';

interface DeleteEventDialogProps {
  event: EventItem;
  onConfirm: (id: string) => Promise<void>;
  onClose: () => void;
}

export function DeleteEventDialog({ event, onConfirm, onClose }: Readonly<DeleteEventDialogProps>) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    if (!deleting) onClose();
  };

  const handleConfirm = async () => {
    setError(null);
    setDeleting(true);
    try {
      await onConfirm(event.id);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar el evento.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppDialog title="Eliminar evento" size="md" onClose={handleClose}>
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-error/20 bg-error/10 p-3.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-on-surface">
            ¿Seguro que deseas eliminar <strong className="font-bold">{event.name}</strong>? Esta
            acción no se puede deshacer.
          </p>
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-error">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={deleting}
            className="rounded-xl border border-surface-variant/40 px-4 py-2 text-sm font-semibold text-on-surface hover:bg-surface-variant/20 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={deleting}
            className="rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-800 active:scale-95 disabled:opacity-60"
          >
            {deleting ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </div>
    </AppDialog>
  );
}
