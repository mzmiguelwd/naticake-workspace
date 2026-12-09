import { Minus, Plus, Sparkles } from 'lucide-react';

import { CURRENCY_SYMBOL } from '../../../../utils/currency';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import type { ComboItem } from '../../../combos/combos.types';
import { MAX_COMBO_QUANTITY } from '../../pos.constants';
import { BULK_ENTRY_MESSAGES as M } from './bulk-entry.constants';

interface BulkComboListProps {
  combos: ComboItem[];
  quantities: Record<string, number>;
  disabled: boolean;
  onChange: (comboId: string, quantity: number) => void;
}

/** Combos sold during the shift, each with a quantity. */
export function BulkComboList({
  combos,
  quantities,
  disabled,
  onChange,
}: Readonly<BulkComboListProps>) {
  return (
    <div className="space-y-2">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant">
        <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        <span>{M.combosTitle}</span>
      </p>
      <div className="space-y-2">
        {combos.map((combo) => {
          const qty = quantities[combo.id] ?? 0;
          return (
            <div
              key={combo.id}
              className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                qty > 0
                  ? 'border-primary/40 bg-primary/5'
                  : 'border-surface-variant/30 bg-surface-container-lowest'
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-on-surface">{combo.name}</p>
                <p className="text-xs font-semibold tabular-nums text-on-surface-variant">
                  {M.comboDiscount(`${CURRENCY_SYMBOL}${formatCatalogPrice(combo.discountAmount)}`)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={disabled || qty <= 0}
                  onClick={() => onChange(combo.id, Math.max(0, qty - 1))}
                  aria-label={M.removeCombo(combo.name)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-variant/40 bg-surface text-on-surface transition-colors hover:border-primary/50 active:scale-95 disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="w-8 text-center text-sm font-bold tabular-nums text-on-surface">
                  {qty}
                </span>
                <button
                  type="button"
                  disabled={disabled || qty >= MAX_COMBO_QUANTITY}
                  onClick={() => onChange(combo.id, Math.min(MAX_COMBO_QUANTITY, qty + 1))}
                  aria-label={M.addCombo(combo.name)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/40 bg-primary/10 text-primary transition-colors hover:bg-primary/20 active:scale-95 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
