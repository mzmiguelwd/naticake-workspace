import { useRef, useState } from 'react';

import { useCan } from '../../../auth/auth.store';
import {
  createCancellationFlow,
  isFinalStatus,
  type CancellationState,
} from '../../../orders/cancellation-flow';
import { CancelOrderDialog } from '../../../orders/components/CancelOrderDialog';
import { ORDER_STATUS_LABELS, ORDERS_MESSAGES } from '../../../orders/orders.constants';
import { Button } from '../../../../components/ui/Button';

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
      className="rounded-2xl border border-error/20 bg-error/5 p-4 flex flex-col gap-3 shadow-sm"
    >
      <h2 className="font-bold text-error text-sm">{ORDERS_MESSAGES.cancelPanelTitle}</h2>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void flow.lookup();
        }}
      >
        <div className="flex-1 min-w-50">
          <input
            inputMode="numeric"
            placeholder={ORDERS_MESSAGES.orderNumberLabel}
            value={state.searchNumber}
            disabled={state.busy || state.dialog}
            onChange={(event) => flow.changeNumber(event.target.value)}
            className="w-full bg-surface-container-lowest border border-surface-variant/40 px-3 py-2.5 rounded-xl text-base focus:outline-none focus:border-error focus:ring-1 focus:ring-error shadow-sm"
          />
        </div>
        <Button
          type="submit"
          variant="danger"
          isLoading={state.busy && !state.dialog}
          disabled={state.busy || state.dialog || !state.searchNumber}
        >
          {ORDERS_MESSAGES.lookup}
        </Button>
      </form>

      <div role="status" aria-live="polite" className="text-sm font-medium text-on-surface-variant">
        {state.message}
      </div>
      {state.uncertain && (
        <p role="alert" className="text-sm text-error">
          {ORDERS_MESSAGES.uncertain}
        </p>
      )}

      {state.order && (
        <div className="flex flex-col gap-3 bg-surface-container-lowest p-3 rounded-xl border border-surface-variant/20 mt-1">
          <p className="font-bold text-sm text-on-surface">
            Pedido #{state.order.orderNumber}{' '}
            <span className="font-normal text-on-surface-variant">
              • {ORDER_STATUS_LABELS[state.order.status]}
            </span>
          </p>
          {isFinalStatus(state.order.status) ? (
            <p className="text-xs text-error font-semibold">{ORDERS_MESSAGES.notCancellable}</p>
          ) : (
            <button
              ref={returnFocus}
              type="button"
              disabled={state.busy}
              onClick={() => flow.open()}
              className="rounded-lg border border-error/30 bg-error/10 text-error px-4 py-2 text-sm font-bold active:scale-95 transition-all"
            >
              {ORDERS_MESSAGES.cancelThisOrder}
            </button>
          )}
        </div>
      )}

      {state.dialog && state.order && (
        <CancelOrderDialog
          orderNumber={state.order.orderNumber}
          status={state.order.status}
          requiresRefundConfirmation={state.order.requiresRefundConfirmation}
          isCanceling={state.busy}
          onClose={close}
          onConfirm={(reason, refund) => {
            void flow.cancel(reason, refund);
          }}
        />
      )}
    </section>
  );
}
