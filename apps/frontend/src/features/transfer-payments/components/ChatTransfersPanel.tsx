import { useState } from 'react';
import { ChevronDown, Receipt } from 'lucide-react';

import { InlineAlert } from '../../../components/ui/InlineAlert';
import { RemoteFileDialog } from '../../../components/ui/RemoteFileDialog';
import { useRequest } from '../../../hooks/useRequest';
import { formatAmount, formatOrderNumber } from '../../orders/orders.utils';
import { transferPaymentsApi } from '../transfer-payments.api';
import { TRANSFERS_MESSAGES as M } from '../transfer-payments.constants';
import type { TransferOrder } from '../transfer-payments.types';
import { ConfirmTransferDialog } from './ConfirmTransferDialog';
import { RejectProofDialog } from './RejectProofDialog';
import { TransferOrderItem } from './TransferOrderItem';

interface ChatTransfersPanelProps {
  sessionId: string;
  /** Changes when the conversation gets new messages: a new proof reloads the orders. */
  refreshKey: number;
}

type OpenDialog =
  | { kind: 'view'; paymentId: string; orderLabel: string }
  | { kind: 'confirm'; order: TransferOrder }
  | { kind: 'reject'; paymentId: string; orderLabel: string }
  | null;

const labelOf = (order: TransferOrder) =>
  formatOrderNumber({ orderNumber: order.orderNumber, isTest: order.isTest });

/**
 * Under the chat header: the customer's WhatsApp orders that still owe money. The proof opens
 * from WhatsApp on demand, and the payment is confirmed or the proof rejected from here; the
 * customer is told by WhatsApp. Hidden when nothing is owed.
 */
export function ChatTransfersPanel({ sessionId, refreshKey }: Readonly<ChatTransfersPanelProps>) {
  const { data, error, retry } = useRequest(
    () => transferPaymentsApi.listForSession(sessionId),
    [sessionId, refreshKey],
    M.loadFailed,
  );
  const [expanded, setExpanded] = useState<boolean | null>(null);
  const [dialog, setDialog] = useState<OpenDialog>(null);

  const orders = data ?? [];
  if (orders.length === 0 && !error) return null;

  const proofCount = orders.filter((order) => order.proofs.length > 0).length;
  const totalBalance = orders.reduce((sum, order) => sum + order.balance, 0);
  // Opens by itself while a proof waits; after that the person decides.
  const isOpen = expanded ?? proofCount > 0;
  const findOrder = (paymentId: string) =>
    orders.find((order) => order.proofs.some((proof) => proof.paymentId === paymentId));
  const done = () => {
    setDialog(null);
    retry();
  };

  return (
    <section className="border-b border-surface-variant/20 bg-surface-container-lowest">
      <button
        type="button"
        onClick={() => setExpanded(!isOpen)}
        aria-expanded={isOpen}
        aria-label={M.toggle(isOpen)}
        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Receipt className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-on-surface">{M.title}</span>
          <span className="block truncate text-xs text-on-surface-variant">
            {M.summary(orders.length, formatAmount(totalBalance))}
          </span>
        </span>
        {proofCount > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold tabular-nums text-on-primary">
            {proofCount}
          </span>
        )}
        <ChevronDown
          className={`h-4 w-4 text-on-surface-variant transition-transform ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="max-h-[50dvh] space-y-2.5 overflow-y-auto overscroll-contain border-t border-surface-variant/15 bg-surface-container-low/70 px-3 pb-3 pt-2.5">
          {error && <InlineAlert message={error.message} />}
          <p className="px-1 text-xs text-on-surface-variant">{M.check}</p>
          <ul className="space-y-2">
            {orders.map((order) => (
              <TransferOrderItem
                key={order.orderId}
                order={order}
                onView={(paymentId) =>
                  setDialog({ kind: 'view', paymentId, orderLabel: labelOf(order) })
                }
                onConfirm={(item) => setDialog({ kind: 'confirm', order: item })}
                onReject={(paymentId) =>
                  setDialog({ kind: 'reject', paymentId, orderLabel: labelOf(order) })
                }
              />
            ))}
          </ul>
        </div>
      )}

      {dialog?.kind === 'view' && (
        <RemoteFileDialog
          title={M.fileTitle(dialog.orderLabel)}
          alt={M.fileAlt(dialog.orderLabel)}
          load={() => transferPaymentsApi.proofFile(dialog.paymentId)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'confirm' && (
        <ConfirmTransferDialog
          order={dialog.order}
          orderLabel={labelOf(dialog.order)}
          onClose={() => setDialog(null)}
          onDone={done}
        />
      )}
      {dialog?.kind === 'reject' && findOrder(dialog.paymentId) && (
        <RejectProofDialog
          paymentId={dialog.paymentId}
          orderLabel={dialog.orderLabel}
          onClose={() => setDialog(null)}
          onDone={done}
        />
      )}
    </section>
  );
}
