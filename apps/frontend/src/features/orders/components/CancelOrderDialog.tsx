import { useEffect, useRef, useState } from 'react';

import { validateCancellation } from '../cancellation-flow';
import {
  CANCEL_REASON_MAX_LENGTH,
  ORDER_STATUS_LABELS,
  ORDERS_MESSAGES,
} from '../orders.constants';
import type { CancellationContext } from '../orders.types';
import { Button } from '../../../components/ui/Button';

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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');
  const [refund, setRefund] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  const validation = validateCancellation(reason, refund, order.requiresRefundConfirmation);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cancel-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-surface text-on-surface p-6 backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-4">
        <h2 id="cancel-title" className="text-lg font-bold">
          {ORDERS_MESSAGES.dialogTitle} #{order.orderNumber}
        </h2>
        <p>
          {ORDERS_MESSAGES.consultedStatus}: {ORDER_STATUS_LABELS[order.status]}
        </p>
        <label className="flex flex-col gap-2">
          {ORDERS_MESSAGES.reasonLabel}
          <textarea
            autoFocus
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            disabled={busy}
            maxLength={CANCEL_REASON_MAX_LENGTH}
            className="rounded-lg border p-3"
          />
        </label>
        {order.requiresRefundConfirmation && (
          <>
            <p>{ORDERS_MESSAGES.refundWarning}</p>
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={refund}
                onChange={(event) => setRefund(event.target.checked)}
                disabled={busy}
              />
              {ORDERS_MESSAGES.refundCheckbox}
            </label>
          </>
        )}
        <p className="text-sm">{ORDERS_MESSAGES.failureHint}</p>
        {validation && <p className="text-sm">{validation}</p>}
        <div className="flex gap-3">
          <button type="button" disabled={busy} onClick={onClose}>
            {ORDERS_MESSAGES.back}
          </button>
          <Button
            variant="danger"
            isLoading={busy}
            disabled={Boolean(validation)}
            onClick={() => onCancel(reason, refund)}
          >
            {ORDERS_MESSAGES.confirmCancel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
