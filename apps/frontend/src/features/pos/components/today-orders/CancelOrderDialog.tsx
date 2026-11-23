import { useState, type SubmitEvent } from 'react';
import { AlertOctagon } from 'lucide-react';

import { AppDialog } from '../../../../components/ui/AppDialog';

const MIN_REASON_LENGTH = 5;
const MAX_REASON_LENGTH = 200;

interface CancelOrderDialogProps {
  orderNumber: number;
  isOpen: boolean;
  isCanceling: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export function CancelOrderDialog({
  orderNumber,
  isOpen,
  isCanceling,
  error,
  onClose,
  onConfirm,
}: Readonly<CancelOrderDialogProps>) {
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const isDisabled = isCanceling || reason.trim().length < MIN_REASON_LENGTH;

  const handleClose = () => {
    if (isCanceling) return;
    setReason('');
    onClose();
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isDisabled) {
      onConfirm(reason.trim());
    }
  };

  return (
    <AppDialog title={`Anular Pedido #${orderNumber}`} size="md" onClose={handleClose}>
      <form onSubmit={handleSubmit} className="flex flex-col">
        {/* Warning banner */}
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-error/20 bg-error/10 p-3.5">
          <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-on-surface">
            Esta acción <strong className="font-bold">no se puede deshacer</strong>. El pedido
            pasará a estado cancelado y los productos regresarán al inventario.
          </p>
        </div>

        {/* Cancellation reason */}
        <div>
          <label
            htmlFor="cancel-reason"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
          >
            Motivo de la cancelación <span className="text-error">*</span>
          </label>
          <textarea
            id="cancel-reason"
            required
            minLength={MIN_REASON_LENGTH}
            maxLength={MAX_REASON_LENGTH}
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Ej. El cliente se arrepintió, producto agotado, etc."
            disabled={isCanceling}
            className="w-full resize-none rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/50 shadow-sm transition-all focus:border-error focus:outline-none focus:ring-1 focus:ring-error disabled:bg-surface-variant/20 disabled:opacity-50"
          />
          <p className="mt-1.5 text-right text-[11px] text-on-surface-variant/70">
            Mínimo {MIN_REASON_LENGTH} caracteres
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-error/20 bg-error/10 p-3 text-center text-sm font-medium text-error"
          >
            {error}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isCanceling}
            className="rounded-xl border border-surface-variant/40 px-4 py-2.5 text-sm font-semibold text-on-surface transition-colors hover:bg-surface-variant/20 active:scale-95 disabled:opacity-50"
          >
            Atrás
          </button>
          <button
            type="submit"
            disabled={isDisabled}
            className="rounded-xl bg-error px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isCanceling ? 'Procesando…' : 'Confirmar Anulación'}
          </button>
        </div>
      </form>
    </AppDialog>
  );
}
