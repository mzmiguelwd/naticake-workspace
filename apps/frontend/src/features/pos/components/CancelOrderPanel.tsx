import { useRef, useState } from 'react';
import { useCan } from '../../auth/auth.store';
import { AsyncButton } from '../../../components/ui/states/AsyncButton';
import { createCancellationFlow, type CancellationState } from '../../orders/cancellation-flow';
import { CancelOrderDialog } from '../../orders/components/CancelOrderDialog';
import { statusLabels } from '../../orders/orders.types';
export function CancelOrderPanel() {
  const allowed = useCan('orders:cancel');
  const [state, setState] = useState<CancellationState>({
    searchNumber: '',
    busy: false,
    order: null,
    dialog: false,
    message: '',
    uncertain: false,
  });
  const [flow] = useState(() => createCancellationFlow(setState));
  const returnFocus = useRef<HTMLButtonElement>(null);
  if (!allowed) return null;
  const close = () => {
    flow.close();
    returnFocus.current?.focus();
  };
  return (
    <section
      aria-label="Cancelación de pedidos"
      className="m-4 rounded-2xl border border-surface-variant/30 bg-surface p-4 flex flex-col gap-3"
    >
      <h2 className="font-bold">Cancelar un pedido</h2>
      <form
        className="flex flex-wrap gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void flow.lookup();
        }}
      >
        <label className="flex flex-col gap-1">
          Número de pedido
          <input
            inputMode="numeric"
            value={state.searchNumber}
            disabled={state.busy || state.dialog}
            onChange={(event) => flow.changeNumber(event.target.value)}
            className="border rounded-lg p-2"
          />
        </label>
        <AsyncButton
          type="submit"
          isLoading={state.busy && !state.dialog}
          disabled={state.busy || state.dialog}
        >
          Consultar pedido
        </AsyncButton>
      </form>
      <div role="status" aria-live="polite">
        {state.message}
      </div>
      {state.uncertain && (
        <p role="alert">
          El resultado es incierto. Consulta nuevamente el pedido para comprobar su estado.
        </p>
      )}
      {state.order && (
        <div className="flex flex-col gap-2">
          <p>
            Pedido #{state.order.orderNumber} · {statusLabels[state.order.status]}
          </p>
          {!['DELIVERED', 'CANCELLED'].includes(state.order.status) ? (
            <button
              ref={returnFocus}
              type="button"
              disabled={state.busy}
              onClick={() => flow.open()}
              className="rounded-lg border p-2"
            >
              Cancelar este pedido
            </button>
          ) : (
            <p>Este pedido no admite cancelación.</p>
          )}
        </div>
      )}
      {state.dialog && state.order && (
        <CancelOrderDialog
          order={state.order}
          busy={state.busy}
          onClose={close}
          onCancel={(reason, refund) => {
            void flow.cancel(reason, refund);
          }}
        />
      )}
    </section>
  );
}
