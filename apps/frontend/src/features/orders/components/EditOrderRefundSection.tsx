import { Check, Undo2 } from 'lucide-react';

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
  const amount = formatCurrency(refundAmount);

  return (
    <section className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800"
        >
          <Undo2 className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-900/80">
            Devolución al cliente
          </p>
          <p className="font-display text-2xl font-bold tabular-nums text-amber-950">{amount}</p>
          <p className="mt-0.5 text-xs text-amber-900/80">
            El nuevo total es menor a lo que el cliente ya pagó.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold text-on-surface">¿Cómo le devolviste el dinero?</p>
        {/* Segmented control, same pattern as Programación in the checkout */}
        <div
          role="radiogroup"
          aria-label="Método de devolución"
          className="grid grid-cols-3 gap-1 rounded-xl border border-outline-variant/40 bg-surface-container-high/80 p-1"
        >
          {REFUND_METHOD_OPTIONS.map(({ value, label }) => {
            const isSelected = refundMethod === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={disabled}
                onClick={() => onMethodChange(value)}
                className={`rounded-lg py-2 text-xs font-bold transition-all active:scale-[0.98] sm:text-sm ${
                  isSelected
                    ? 'bg-surface-container-lowest text-primary shadow-sm ring-1 ring-black/5'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <label
        className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${
          refundConfirmed
            ? 'border-primary/50 bg-primary/5'
            : 'border-surface-variant/40 bg-surface-container-lowest'
        }`}
      >
        <input
          type="checkbox"
          checked={refundConfirmed}
          disabled={disabled}
          onChange={(event) => onConfirmedChange(event.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 ${
            refundConfirmed ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant'
          }`}
        >
          {refundConfirmed && <Check className="h-4 w-4" />}
        </span>
        <span className="text-sm font-semibold text-on-surface">
          Ya le entregué {amount} al cliente
        </span>
      </label>
    </section>
  );
}
