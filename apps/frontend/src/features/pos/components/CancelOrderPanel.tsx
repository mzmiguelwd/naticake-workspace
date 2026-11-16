import { useRef, useState } from 'react';

import { AsyncButton } from '../../../components/ui/AsyncButton';
import { useCan } from '../../auth/auth.store';
import {
  createCancellationFlow,
  isFinalStatus,
  type CancellationState,
} from '../../orders/cancellation-flow';
import { CancelOrderDialog } from '../../orders/components/CancelOrderDialog';
import { ORDER_STATUS_LABELS, ORDERS_MESSAGES } from '../../orders/orders.constants';

const INITIAL_STATE: CancellationState = {
  searchNumber: '',
  busy: false,
  order: null,
  dialog: false,
  message: '',
  uncertain: false,
};

export function CancelOrderPanel() {
  const allowed = useCan('orders:cancel');
  const [state, setState] = useState<CancellationState>(INITIAL_STATE);
  const [flow] = useState(() => createCancellationFlow(setState));
  const returnFocus = useRef<HTMLButtonElement>(null);

  if (!allowed) return null;

  const close = () => {
    flow.close();
    returnFocus.current?.focus();
  };

  return (
    <section
      aria-label={ORDERS_MESSAGES.cancelPanelLabel}
      className="m-4 rounded-2xl border border-surface-variant/30 bg-surface p-4 flex flex-col gap-3"
    >
      <h2 className="font-bold">{ORDERS_MESSAGES.cancelPanelTitle}</h2>
      <form
        className="flex flex-wrap gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void flow.lookup();
        }}
      >
        <label className="flex flex-col gap-1">
          {ORDERS_MESSAGES.orderNumberLabel}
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
          {ORDERS_MESSAGES.lookup}
        </AsyncButton>
      </form>
      <div role="status" aria-live="polite">
        {state.message}
      </div>
      {state.uncertain && <p role="alert">{ORDERS_MESSAGES.uncertain}</p>}
      {state.order && (
        <div className="flex flex-col gap-2">
          <p>
            Pedido #{state.order.orderNumber} · {ORDER_STATUS_LABELS[state.order.status]}
          </p>
          {isFinalStatus(state.order.status) ? (
            <p>{ORDERS_MESSAGES.notCancellable}</p>
          ) : (
            <button
              ref={returnFocus}
              type="button"
              disabled={state.busy}
              onClick={() => flow.open()}
              className="rounded-lg border p-2"
            >
              {ORDERS_MESSAGES.cancelThisOrder}
            </button>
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
