import { useState, type SubmitEvent } from 'react';

import { AppDialog } from '../../../../components/ui/AppDialog';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import type { PaymentEntry } from '../../../orders/orders.types';
import { CURRENCY_SYMBOL } from '../../pos.constants';
import { CheckoutPayment } from '../checkout/CheckoutPayment';

interface RecordPaymentDialogProps {
  orderNumber: number;
  customerLabel: string;
  total: number;
  paidAmount: number;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (payments: PaymentEntry[]) => void;
}

export function RecordPaymentDialog({
  orderNumber,
  customerLabel,
  total,
  paidAmount,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: Readonly<RecordPaymentDialogProps>) {
  const [payments, setPayments] = useState<PaymentEntry[]>([]);

  const remainingBalance = Math.max(0, Math.round((total - paidAmount) * 100) / 100);
  const isDisabled = isSubmitting || payments.length === 0;

  const handleClose = () => {
    if (!isSubmitting) onClose();
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isDisabled) {
      onConfirm(payments);
    }
  };

  return (
    <AppDialog
      title={`Cobrar Pedido #${orderNumber}`}
      size="md"
      onClose={handleClose}
      headerBadge={
        <span className="rounded-full border border-surface-variant/30 bg-surface-container-lowest px-2.5 py-0.5 text-xs font-medium text-on-surface-variant">
          {customerLabel}
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col">
        {/* Financial summary */}
        <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl border border-surface-variant/30 bg-surface-container-lowest p-3 text-center shadow-sm">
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

        {/* Multi-payment selector capped at remaining balance */}
        <CheckoutPayment total={remainingBalance} payments={payments} onChange={setPayments} />

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-error/20 bg-error/10 p-3 text-center text-sm font-medium text-error"
          >
            {error}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="rounded-xl border border-surface-variant/40 px-4 py-2.5 text-sm font-semibold text-on-surface transition-colors hover:bg-surface-variant/20 active:scale-95 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isDisabled}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary shadow-sm transition-all hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Registrando…' : 'Registrar Pago'}
          </button>
        </div>
      </form>
    </AppDialog>
  );
}
