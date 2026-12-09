import { Clock, PackageCheck } from 'lucide-react';

import type { InitialOrderStatus } from '../../../orders/orders.types';
import { CHECKOUT_MESSAGES } from '../../pos.constants';

const OPTIONS = [
  { value: 'DELIVERED', label: CHECKOUT_MESSAGES.deliveredNow, icon: PackageCheck },
  { value: 'PENDING', label: CHECKOUT_MESSAGES.toPrepare, icon: Clock },
] as const satisfies readonly { value: InitialOrderStatus; label: string; icon: unknown }[];

interface CheckoutInitialStatusProps {
  value: InitialOrderStatus;
  onChange: (status: InitialOrderStatus) => void;
}

/** A counter sale is usually handed over at once; an order to prepare goes to Cocina. */
export function CheckoutInitialStatus({ value, onChange }: Readonly<CheckoutInitialStatusProps>) {
  return (
    <div className="border-t border-surface-variant/25 pt-4">
      <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-on-surface-variant">
        {CHECKOUT_MESSAGES.initialStatus}
      </h3>
      <div
        role="radiogroup"
        aria-label={CHECKOUT_MESSAGES.initialStatus}
        className="grid grid-cols-2 gap-2.5"
      >
        {OPTIONS.map(({ value: option, label, icon: Icon }) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={value === option}
            onClick={() => onChange(option)}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition-all active:scale-95 ${
              value === option
                ? 'border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary'
                : 'border-surface-variant/40 text-on-surface hover:bg-surface-variant/10'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
