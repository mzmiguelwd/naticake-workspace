import { AlertTriangle } from 'lucide-react';

import { formatCurrency } from '../../../utils/currency';
import type { PaymentMethod } from '../orders.types';

const REFUND_METHOD_OPTIONS: readonly { value: PaymentMethod; label: string }[] = [
  { value: 'CASH', label: 'Efectivo' },
  { value: 'BANK_TRANSFER', label: 'Transferencia' },
  { value: 'CARD', label: 'Tarjeta' },
];

interface EditOrderRefundSectionProps {
  refundAmount: number;
  refundMethod: PaymentMethod;
  refundConfirmed: boolean;
  disabled: boolean;
  onMethodChange: (method: PaymentMethod) => void;
  onConfirmedChange: (confirmed: boolean) => void;
}

/** Shown when the new total is below what was already paid: the difference goes back. */
export function EditOrderRefundSection({
  refundAmount,
  refundMethod,
  refundConfirmed,
  disabled,
  onMethodChange,
  onConfirmedChange,
}: Readonly<EditOrderRefundSectionProps>) {
  return (
    <section className="space-y-3 rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 text-sm text-amber-950">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <div>
          <p className="font-bold">
            Devolución requerida:{' '}
            <span className="tabular-nums">{formatCurrency(refundAmount)}</span>
          </p>
          <p className="mt-0.5 text-xs text-amber-900/80">
            El nuevo total es menor al monto ya abonado. Indica cómo devolviste la diferencia al
            cliente.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {REFUND_METHOD_OPTIONS.map(({ value, label }) => {
          const isSelected = refundMethod === value;
          return (
            <button
              key={value}
              type="button"
              disabled={disabled}
              onClick={() => onMethodChange(value)}
              className={`rounded-lg border px-2.5 py-2 text-xs font-bold transition-colors ${
                isSelected
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-surface-variant/40 bg-surface-container-lowest text-on-surface hover:border-primary/40'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 text-xs font-semibold">
        <input
          type="checkbox"
          checked={refundConfirmed}
          disabled={disabled}
          onChange={(event) => onConfirmedChange(event.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-amber-400 accent-primary"
        />
        <span>
          Confirmo que entregué la devolución de {formatCurrency(refundAmount)} al cliente
        </span>
      </label>
    </section>
  );
}
