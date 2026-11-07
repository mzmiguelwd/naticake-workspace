import { useEffect, useRef, useState } from 'react';
import { AsyncButton } from '../../../components/ui/states/AsyncButton';
import { validateCancellation } from '../cancellation-flow';
import { statusLabels, type CancellationContext } from '../orders.types';
export function CancelOrderDialog({
  order,
  busy,
  onCancel,
  onClose,
}: {
  order: CancellationContext;
  busy: boolean;
  onCancel: (reason: string, refund: boolean) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const [reason, setReason] = useState('');
  const [refund, setRefund] = useState(false);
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
          Cancelar pedido #{order.orderNumber}
        </h2>
        <p>Estado consultado: {statusLabels[order.status]}</p>
        <label className="flex flex-col gap-2">
          Motivo (5 a 200 caracteres)
          <textarea
            autoFocus
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            disabled={busy}
            maxLength={200}
            className="rounded-lg border p-3"
          />
        </label>
        {order.requiresRefundConfirmation && (
          <>
            <p>
              Debes devolver por fuera de Naticake todos los pagos confirmados. El sistema no
              transfiere dinero ni verifica la devolución.
            </p>
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={refund}
                onChange={(event) => setRefund(event.target.checked)}
                disabled={busy}
              />
              Confirmo que ya realicé la devolución externa de todos los pagos confirmados.
            </label>
          </>
        )}
        <p className="text-sm">
          Si ya devolviste dinero y la cancelación falla, revisa el estado y concilia la devolución.
          Si no recibes respuesta, consulta nuevamente antes de repetir.
        </p>
        {validation && <p className="text-sm">{validation}</p>}
        <div className="flex gap-3">
          <button type="button" disabled={busy} onClick={onClose}>
            Volver
          </button>
          <AsyncButton
            isLoading={busy}
            disabled={Boolean(validation)}
            onClick={() => onCancel(reason, refund)}
          >
            Confirmar cancelación
          </AsyncButton>
        </div>
      </div>
    </dialog>
  );
}
