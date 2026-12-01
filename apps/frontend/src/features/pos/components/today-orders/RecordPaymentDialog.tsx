import { useState, type SubmitEvent } from 'react';

import { Button } from '../../../../components/ui/Button';
import { Dialog } from '../../../../components/ui/Dialog';
import { InlineAlert } from '../../../../components/ui/InlineAlert';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import type { PaymentEntry } from '../../../orders/orders.types';
import { CURRENCY_SYMBOL } from '../../pos.constants';
import { CheckoutPayment } from '../checkout/CheckoutPayment';

interface RecordPaymentDialogProps {
  orderNumber: number;
  customerLabel: string;
  total: number;
  paidAmount: number;
  canDeliver?: boolean;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (payments: PaymentEntry[], markAsDelivered: boolean) => void;
}

export function RecordPaymentDialog({
  orderNumber,
  customerLabel,
  total,
  paidAmount,
  canDeliver = false,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: Readonly<RecordPaymentDialogProps>) {
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [markAsDelivered, setMarkAsDelivered] = useState(false);

  const remainingBalance = Math.max(0, Math.round((total - paidAmount) * 100) / 100);
  const isDisabled = isSubmitting || payments.length === 0;

  const handleClose = () => {
    if (!isSubmitting) onClose();
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isDisabled) {
      onConfirm(payments, canDeliver && markAsDelivered);
    }
  };

  return (
    <Dialog
      title={`Cobrar pedido #${orderNumber}`}
      size="md"
      onClose={handleClose}
      headerBadge={
        <span className="rounded-full border border-surface-variant/30 bg-surface-container-lowest px-2.5 py-0.5 text-xs font-medium text-on-surface-variant">
          {customerLabel}
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Financial summary */}
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-surface-variant/30 bg-surface-container-lowest p-3 text-center shadow-sm">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              Total
            </p>
            <p className="mt-0.5 text-sm font-black tabular-nums text-on-surface">
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(total)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              Abonado
            </p>
            <p className="mt-0.5 text-sm font-black tabular-nums text-primary">
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(paidAmount)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              Saldo
            </p>
            <p className="mt-0.5 text-sm font-black tabular-nums text-error">
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(remainingBalance)}
            </p>
          </div>
        </div>

        {/* Multi-payment selector */}
        <CheckoutPayment total={remainingBalance} payments={payments} onChange={setPayments} />

        {canDeliver && (
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface">
            <input
              type="checkbox"
              checked={markAsDelivered}
              onChange={(event) => setMarkAsDelivered(event.target.checked)}
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-surface-variant accent-primary"
            />
            <span className="font-medium">Marcar también como entregado</span>
          </label>
        )}

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isDisabled}
            isLoading={isSubmitting}
            loadingText="Registrando…"
          >
            Registrar pago
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
