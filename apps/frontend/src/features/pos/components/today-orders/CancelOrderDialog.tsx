import { useState, type SubmitEvent } from 'react';
import { AlertOctagon } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { Dialog } from '../../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../../components/ui/FormField';
import { InlineAlert } from '../../../../components/ui/InlineAlert';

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
    <Dialog title={`Anular pedido #${orderNumber}`} size="md" onClose={handleClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-xl border border-error/20 bg-error/10 p-3.5">
          <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-on-surface">
            Esta acción <strong className="font-bold">no se puede deshacer</strong>. El pedido
            pasará a estado cancelado y los productos regresarán al inventario.
          </p>
        </div>

        <FormField
          id="pos-cancel-reason"
          label="Motivo de la cancelación *"
          hint={`Mínimo ${MIN_REASON_LENGTH} caracteres`}
        >
          {(aria) => (
            <textarea
              id="pos-cancel-reason"
              {...aria}
              required
              minLength={MIN_REASON_LENGTH}
              maxLength={MAX_REASON_LENGTH}
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Ej. El cliente se arrepintió, producto agotado, etc."
              disabled={isCanceling}
              className={`${FORM_CONTROL_CLASS} resize-none text-base`}
            />
          )}
        </FormField>

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button variant="secondary" onClick={handleClose} disabled={isCanceling}>
            Atrás
          </Button>
          <Button
            type="submit"
            variant="danger"
            disabled={isDisabled}
            isLoading={isCanceling}
            loadingText="Procesando…"
          >
            Confirmar anulación
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
