import { useState, type SubmitEvent } from 'react';
import { AlertOctagon, AlertTriangle } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { formatCurrency } from '../../../utils/currency';
import { CANCEL_REASON_MAX_LENGTH } from '../orders.constants';
import type { OrderStatus } from '../orders.types';
import { OrderStatusBadge } from './OrderBadges';

const MIN_REASON_LENGTH = 5;

interface CancelOrderDialogProps {
  orderNumber: number;
  status?: OrderStatus;
  requiresRefundConfirmation?: boolean;
  refundAmount?: number;
  isCanceling: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: (reason: string, refundConfirmed: boolean) => void;
}

export function CancelOrderDialog({
  orderNumber,
  status,
  requiresRefundConfirmation = false,
  refundAmount,
  isCanceling,
  error,
  onClose,
  onConfirm,
}: Readonly<CancelOrderDialogProps>) {
  const [reason, setReason] = useState('');
  const [refundConfirmed, setRefundConfirmed] = useState(false);

  const trimmedReason = reason.trim();
  const isReasonValid = trimmedReason.length >= MIN_REASON_LENGTH;
  const isRefundValid = !requiresRefundConfirmation || refundConfirmed;
  const isDisabled = isCanceling || !isReasonValid || !isRefundValid;

  const handleClose = () => {
    if (!isCanceling) onClose();
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isDisabled) {
      onConfirm(trimmedReason, refundConfirmed);
    }
  };

  return (
    <Dialog title={`Anular pedido #${orderNumber}`} size="md" onClose={handleClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {status && (
          <div className="flex items-center justify-between rounded-xl border border-surface-variant/25 bg-surface-container-low/60 px-3.5 py-2.5">
            <span className="text-xs font-semibold text-on-surface-variant">Estado actual</span>
            <OrderStatusBadge status={status} />
          </div>
        )}

        <div className="flex items-start gap-3 rounded-xl border border-error/20 bg-error/10 p-3.5">
          <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-on-surface">
            Esta acción <strong className="font-bold">no se puede deshacer</strong>. El pedido
            quedará anulado y se excluirá de los ingresos y reportes de ventas.
          </p>
        </div>

        <FormField
          id="cancel-order-reason"
          label="Motivo de la anulación *"
          hint={`Mínimo ${MIN_REASON_LENGTH} caracteres`}
        >
          {(aria) => (
            <textarea
              id="cancel-order-reason"
              {...aria}
              required
              minLength={MIN_REASON_LENGTH}
              maxLength={CANCEL_REASON_MAX_LENGTH}
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Ej. El cliente desistió del pedido, producto agotado…"
              disabled={isCanceling}
              className={`${FORM_CONTROL_CLASS} resize-none`}
            />
          )}
        </FormField>

        {requiresRefundConfirmation && (
          <div className="flex flex-col gap-3 rounded-xl border border-amber-300/70 bg-amber-50/70 p-3.5 text-amber-950">
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <p className="text-xs font-medium leading-relaxed">
                Este pedido ya tiene pagos confirmados
                {refundAmount !== undefined && refundAmount > 0
                  ? ` por ${formatCurrency(refundAmount)}`
                  : ''}
                . Confirma que devolviste el dinero al cliente antes de anularlo.
              </p>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs font-semibold">
              <input
                type="checkbox"
                checked={refundConfirmed}
                onChange={(event) => setRefundConfirmed(event.target.checked)}
                disabled={isCanceling}
                className="mt-0.5 h-4 w-4 rounded border-amber-400 accent-primary"
              />
              <span>
                Confirmo que entregué la devolución
                {refundAmount !== undefined && refundAmount > 0
                  ? ` de ${formatCurrency(refundAmount)}`
                  : ''}{' '}
                al cliente
              </span>
            </label>
          </div>
        )}

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button type="button" variant="secondary" disabled={isCanceling} onClick={handleClose}>
            Volver
          </Button>
          <Button
            type="submit"
            variant="danger"
            disabled={isDisabled}
            isLoading={isCanceling}
            loadingText="Anulando…"
          >
            Confirmar anulación
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
