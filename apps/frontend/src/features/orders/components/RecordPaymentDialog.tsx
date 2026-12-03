import { useState, type SubmitEvent } from 'react';
import { User } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { formatCurrency } from '../../../utils/currency';
import type { PaymentEntry } from '../../orders/orders.types';
import { CheckoutPayment } from '../../pos/components/checkout/CheckoutPayment';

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
  const payingNow = Math.round(payments.reduce((sum, item) => sum + item.amount, 0) * 100) / 100;
  const isDisabled = isSubmitting || payments.length === 0 || payingNow <= 0;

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
    <Dialog title={`Cobrar pedido #${orderNumber}`} size="md" onClose={handleClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Cliente + resumen financiero */}
        <div className="rounded-xl border border-surface-variant/20 bg-surface-container-low/60 p-3">
          <p className="mb-2.5 flex items-center gap-1.5 border-b border-surface-variant/20 pb-2 text-xs font-semibold text-on-surface-variant">
            <User className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
            <span className="truncate">{customerLabel}</span>
          </p>

          <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Total
              </p>
              <p className="mt-0.5 text-sm font-black text-on-surface">{formatCurrency(total)}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Abonado
              </p>
              <p className="mt-0.5 text-sm font-semibold text-on-surface-variant">
                {formatCurrency(paidAmount)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Saldo
              </p>
              <p className="mt-0.5 text-sm font-black text-primary">
                {formatCurrency(remainingBalance)}
              </p>
            </div>
          </div>
        </div>

        {/* Selector de pagos sin encabezado duplicado */}
        <CheckoutPayment
          total={remainingBalance}
          payments={payments}
          showHeader={false}
          onChange={setPayments}
        />

        {canDeliver && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/25 bg-surface-container-lowest px-3.5 py-2.5">
            <div>
              <p className="text-sm font-medium text-on-surface">Marcar como entregado</p>
              <p className="text-xs text-on-surface-variant">
                Actualiza el estado del pedido al confirmar este pago.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={markAsDelivered}
              aria-label="Marcar como entregado"
              disabled={isSubmitting}
              onClick={() => setMarkAsDelivered((current) => !current)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                markAsDelivered ? 'bg-primary' : 'bg-on-surface-variant/35'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                  markAsDelivered ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        )}

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isDisabled}
            isLoading={isSubmitting}
            loadingText="Registrando…"
          >
            {payingNow > 0 ? `Registrar ${formatCurrency(payingNow)}` : 'Registrar pago'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
