import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Wallet, X } from 'lucide-react';
import { formatCatalogPrice } from '../../catalog/catalog.utils';
import { CURRENCY_SYMBOL } from '../pos.constants';
import { CheckoutPayment, type PaymentEntry } from './checkout/CheckoutPayment';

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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);

  const remainingBalance = Math.max(0, Math.round((total - paidAmount) * 100) / 100);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    }
    return () => {
      if (dialog?.open) dialog.close();
      document.body.style.overflow = '';
    };
  }, []);

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (payments.length > 0 && !isSubmitting) {
      onConfirm(payments);
    }
  };

  const isDisabled = isSubmitting || payments.length === 0;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        if (!isSubmitting) onClose();
      }}
      className="m-auto w-full max-w-sm md:max-w-md overflow-hidden rounded-3xl border border-surface-variant/20 bg-surface p-0 shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      {/* Cabecera */}
      <div className="flex items-center justify-between bg-primary/10 px-6 py-4">
        <div className="flex items-center gap-2.5 text-primary">
          <Wallet className="h-5 w-5" />
          <div>
            <h2 className="text-lg font-black leading-tight tracking-tight">
              Cobrar Pedido #{orderNumber}
            </h2>
            <p className="text-xs font-medium text-on-surface-variant">{customerLabel}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="rounded-full p-2 text-primary transition-colors hover:bg-primary/20 active:scale-95 disabled:opacity-50"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col p-6">
        {/* Resumen financiero */}
        <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl border border-surface-variant/30 bg-surface-variant/20 p-3 text-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              Total
            </p>
            <p className="text-sm font-black text-on-surface">
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(total)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              Abonado
            </p>
            <p className="text-sm font-black text-emerald-600">
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(paidAmount)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              Saldo
            </p>
            <p className="text-sm font-black text-error">
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(remainingBalance)}
            </p>
          </div>
        </div>

        {/* Reutilizamos el selector de pagos múltiples con el saldo pendiente como límite */}
        <CheckoutPayment total={remainingBalance} payments={payments} onChange={setPayments} />

        {error && (
          <div className="mt-4 rounded-xl border border-error/20 bg-error/10 p-3 text-center text-sm font-bold text-error">
            {error}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl px-5 py-2.5 text-sm font-bold text-on-surface transition-colors hover:bg-surface-variant/30 active:scale-95 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isDisabled}
            className={`rounded-xl px-5 py-2.5 text-sm font-bold transition-all ${
              isDisabled
                ? 'bg-gray-200 text-gray-500 shadow-none'
                : 'bg-primary text-on-primary shadow-md hover:opacity-90 active:scale-95'
            }`}
          >
            {isSubmitting ? 'Registrando...' : 'Registrar Pago'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
