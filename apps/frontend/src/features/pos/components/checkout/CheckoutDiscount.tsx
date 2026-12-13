import { Minus, Plus, Sparkles, X } from 'lucide-react';

import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { useCombos } from '../../../combos/combos.hooks';
import type { ComboItem } from '../../../combos/combos.types';
import type { OrderDiscountEntry } from '../../../orders/orders.types';
import { CURRENCY_SYMBOL } from '../../../../utils/currency';
import { CHECKOUT_MESSAGES } from '../../pos.constants';
import { ManualDiscountsEditor } from '../../../orders/order-form/ManualDiscountsEditor';

import type { SelectedCombo } from './checkout.types';

interface CheckoutDiscountProps {
  subtotal: number;
  selectedCombos: SelectedCombo[];
  onCombosChange: (combos: SelectedCombo[]) => void;
  discounts: OrderDiscountEntry[];
  onDiscountsChange: (discounts: OrderDiscountEntry[]) => void;
  errors: Record<string, string>;
}

export function CheckoutDiscount({
  subtotal,
  selectedCombos,
  onCombosChange,
  discounts,
  onDiscountsChange,
  errors,
}: Readonly<CheckoutDiscountProps>) {
  const { combos: activeCombos } = useCombos(true);

  const combosDiscount = selectedCombos.reduce(
    (sum, combo) => sum + combo.unitDiscount * combo.quantity,
    0,
  );
  const remainingSubtotal = Math.max(0, subtotal - combosDiscount);

  const getComboQuantity = (comboId: string) =>
    selectedCombos.find((item) => item.comboId === comboId)?.quantity ?? 0;

  const handleComboDelta = (combo: ComboItem, delta: 1 | -1) => {
    const currentQty = getComboQuantity(combo.id);
    const nextQty = currentQty + delta;

    if (delta > 0 && combosDiscount + combo.discountAmount >= subtotal) return;

    if (nextQty <= 0) {
      onCombosChange(selectedCombos.filter((item) => item.comboId !== combo.id));
      return;
    }

    if (currentQty === 0) {
      onCombosChange([
        ...selectedCombos,
        {
          comboId: combo.id,
          name: combo.name,
          unitDiscount: combo.discountAmount,
          quantity: 1,
        },
      ]);
      return;
    }

    onCombosChange(
      selectedCombos.map((item) =>
        item.comboId === combo.id ? { ...item, quantity: nextQty } : item,
      ),
    );
  };

  const handleClearAll = () => {
    onCombosChange([]);
    onDiscountsChange([]);
  };

  const hasAnyDiscount = selectedCombos.length > 0 || discounts.length > 0;

  return (
    <div className="space-y-3">
      {/* Active combos with quantity steppers */}
      {(activeCombos.length > 0 || hasAnyDiscount) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            {activeCombos.length > 0 && (
              <span className="text-xs font-semibold text-on-surface-variant">
                {CHECKOUT_MESSAGES.combos.available}
              </span>
            )}
            {hasAnyDiscount && (
              <button
                type="button"
                onClick={handleClearAll}
                className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-error hover:bg-error/10"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{CHECKOUT_MESSAGES.combos.clear}</span>
              </button>
            )}
          </div>

          {activeCombos.length > 0 && (
            <div className="space-y-1.5">
              {activeCombos.map((combo) => {
                const qty = getComboQuantity(combo.id);
                const canIncrement = combosDiscount + combo.discountAmount < subtotal;

                if (qty === 0) {
                  return (
                    <button
                      key={combo.id}
                      type="button"
                      onClick={() => handleComboDelta(combo, 1)}
                      disabled={!canIncrement}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-left text-xs font-bold text-primary transition-all hover:bg-primary/15 active:scale-[0.99] disabled:opacity-40"
                    >
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{combo.name}</span>
                      </span>
                      <span className="shrink-0 tabular-nums">
                        -{CURRENCY_SYMBOL}
                        {formatCatalogPrice(combo.discountAmount)}
                      </span>
                    </button>
                  );
                }

                return (
                  <div
                    key={combo.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-primary bg-primary px-3 py-1.5 text-on-primary shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{combo.name}</p>
                      <p className="text-[11px] font-medium tabular-nums opacity-90">
                        -{CURRENCY_SYMBOL}
                        {formatCatalogPrice(combo.discountAmount * qty)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 rounded-lg bg-on-primary/15 p-0.5">
                      <button
                        type="button"
                        aria-label={CHECKOUT_MESSAGES.combos.removeOne(combo.name)}
                        onClick={() => handleComboDelta(combo, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-on-primary/20 active:scale-95"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-6 text-center text-xs font-black tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        aria-label={CHECKOUT_MESSAGES.combos.addOne(combo.name)}
                        disabled={!canIncrement}
                        onClick={() => handleComboDelta(combo, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-on-primary/20 active:scale-95 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {errors.combos && <p className="text-xs font-medium text-error">{errors.combos}</p>}
        </div>
      )}

      {/* Multiple manual discounts */}
      <div className="border-t border-surface-variant/20 pt-3">
        <ManualDiscountsEditor
          discounts={discounts}
          maxTotalDiscount={remainingSubtotal}
          onChange={onDiscountsChange}
          error={errors.discount || errors.discountReason}
        />
      </div>
    </div>
  );
}
