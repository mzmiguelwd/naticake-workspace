import { useState, type SubmitEvent } from 'react';
import { Phone, User } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { formatCurrency } from '../../../utils/currency';
import type { PaymentEntry } from '../../orders/orders.types';
import { CheckoutPayment } from '../../pos/components/checkout/CheckoutPayment';

interface RecordPaymentDialogProps {
  orderNumber: number;
  customerLabel: string;
  customerPhone?: string | null;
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
  customerPhone,
  total,
  paidAmount,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: Readonly<RecordPaymentDialogProps>) {
  const [payments, setPayments] = useState<PaymentEntry[]>([]);

  const remainingBalance = Math.max(0, Math.round((total - paidAmount) * 100) / 100);
  const payingNow = Math.round(payments.reduce((sum, item) => sum + item.amount, 0) * 100) / 100;
  const isDisabled = isSubmitting || payments.length === 0 || payingNow <= 0;
  const showPhone = Boolean(customerPhone && customerPhone !== customerLabel);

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
    <Dialog title={`Cobrar pedido #${orderNumber}`} size="md" onClose={handleClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Cliente + resumen financiero */}
        <div className="rounded-xl border border-surface-variant/20 bg-surface-container-low/60 p-3">
          <div className="mb-2.5 flex flex-col gap-1 border-b border-surface-variant/20 pb-2 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-on-surface">
              <User className="h-3.5 w-3.5 shrink-0 text-on-surface-variant" aria-hidden="true" />
              <span className="truncate">{customerLabel}</span>
            </p>
            {showPhone && (
              <p className="flex items-center gap-1.5 tabular-nums text-on-surface-variant">
                <Phone className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                <span>{customerPhone}</span>
              </p>
            )}
          </div>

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
