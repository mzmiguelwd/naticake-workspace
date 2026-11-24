import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { validateCancellation } from '../cancellation-flow';
import { CANCEL_REASON_MAX_LENGTH, ORDERS_MESSAGES } from '../orders.constants';
import type { CancellationContext } from '../orders.types';
import { OrderStatusBadge } from './OrderBadges';

type CancelOrderDialogProps = {
  order: CancellationContext;
  busy: boolean;
  onCancel: (reason: string, refund: boolean) => void;
  onClose: () => void;
};

export function CancelOrderDialog({
  order,
  busy,
  onCancel,
  onClose,
}: Readonly<CancelOrderDialogProps>) {
  const [reason, setReason] = useState('');
  const [refund, setRefund] = useState(false);

  const validation = validateCancellation(reason, refund, order.requiresRefundConfirmation);

  return (
    <Dialog
      title={`${ORDERS_MESSAGES.dialogTitle} #${order.orderNumber}`}
      size="md"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between rounded-xl border border-surface-variant/25 bg-surface-container-low px-3.5 py-2.5">
          <span className="text-xs font-semibold text-on-surface-variant">
            {ORDERS_MESSAGES.consultedStatus}
          </span>
          <OrderStatusBadge status={order.status} />
        </div>

        <FormField id="cancel-reason" label={ORDERS_MESSAGES.reasonLabel}>
          {(aria) => (
            <textarea
              id="cancel-reason"
              {...aria}
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={busy}
              maxLength={CANCEL_REASON_MAX_LENGTH}
              className={`${FORM_CONTROL_CLASS} resize-none`}
              placeholder="Describe el motivo de la cancelación…"
            />
          )}
        </FormField>

        {order.requiresRefundConfirmation && (
          <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-950">
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <p className="text-xs font-medium">{ORDERS_MESSAGES.refundWarning}</p>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs font-semibold">
              <input
                type="checkbox"
                checked={refund}
                onChange={(event) => setRefund(event.target.checked)}
                disabled={busy}
                className="mt-0.5 h-4 w-4 rounded border-amber-400 text-primary focus:ring-primary"
              />
              <span>{ORDERS_MESSAGES.refundCheckbox}</span>
            </label>
          </div>
        )}

        <p className="text-xs text-on-surface-variant">{ORDERS_MESSAGES.failureHint}</p>

        {validation && <InlineAlert message={validation} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            {ORDERS_MESSAGES.back}
          </Button>
          <Button
            variant="danger"
            isLoading={busy}
            loadingText="Cancelando…"
            disabled={Boolean(validation)}
            onClick={() => onCancel(reason, refund)}
          >
            {ORDERS_MESSAGES.confirmCancel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
