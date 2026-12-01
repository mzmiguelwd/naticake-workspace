import { Minus, Plus, Sparkles, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';

import { FORM_CONTROL_CLASS } from '../../../../components/ui/FormField';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { useCombos } from '../../../combos/combos.hooks';
import type { ComboItem } from '../../../combos/combos.types';
import { CURRENCY_SYMBOL } from '../../pos.constants';

type DiscountMode = 'amount' | 'target';

const QUICK_REASONS = ['Cliente frecuente', 'Ajuste especial', 'Cortesía'];

export interface SelectedCombo {
  comboId: string;
  name: string;
  unitDiscount: number;
  quantity: number;
}

interface CheckoutDiscountProps {
  subtotal: number;
  selectedCombos: SelectedCombo[];
  onCombosChange: (combos: SelectedCombo[]) => void;
  discount: number;
  discountReason: string;
  onChange: (discount: number, reason: string) => void;
  errors: Record<string, string>;
}

function computeCommittedDiscount(raw: string, mode: DiscountMode, baseSubtotal: number): number {
  const parsed = Number(raw);
  if (!raw.trim() || !Number.isFinite(parsed) || parsed < 0) return 0;

  if (mode === 'target') {
    if (parsed >= baseSubtotal) return 0;
    return Math.max(0, baseSubtotal - parsed);
  }

  if (parsed <= 0) return 0;
  return Math.min(parsed, baseSubtotal);
}

export function CheckoutDiscount({
  subtotal,
  selectedCombos,
  onCombosChange,
  discount,
  discountReason,
  onChange,
  errors,
}: Readonly<CheckoutDiscountProps>) {
  const [mode, setMode] = useState<DiscountMode>('target');
  const [draft, setDraft] = useState<string | null>(null);
  const { combos: activeCombos } = useCombos(true);

  const combosDiscount = selectedCombos.reduce(
    (sum, combo) => sum + combo.unitDiscount * combo.quantity,
    0,
  );
  const remainingSubtotal = Math.max(0, subtotal - combosDiscount);
  const targetPrice = Math.max(0, remainingSubtotal - discount);

  let committedValue = '';
  if (discount > 0) {
    committedValue = String(mode === 'target' ? targetPrice : discount);
  }

  const inputValue = draft ?? committedValue;

  const commitDraft = (raw: string) => {
    setDraft(null);
    const nextDiscount = computeCommittedDiscount(raw, mode, remainingSubtotal);
    onChange(nextDiscount, nextDiscount > 0 ? discountReason : '');
  };

  const handleModeChange = (nextMode: DiscountMode) => {
    if (draft !== null) commitDraft(draft);
    setMode(nextMode);
  };

  const getComboQuantity = (comboId: string) =>
    selectedCombos.find((item) => item.comboId === comboId)?.quantity ?? 0;

  const handleComboDelta = (combo: ComboItem, delta: 1 | -1) => {
    setDraft(null);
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
    setDraft(null);
    onCombosChange([]);
    onChange(0, '');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitDraft(e.currentTarget.value);
      e.currentTarget.blur();
    }
  };

  const hasAnyDiscount = selectedCombos.length > 0 || discount > 0;

  return (
    <div className="space-y-3">
      {/* Active combos with quantity steppers */}
      {(activeCombos.length > 0 || hasAnyDiscount) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            {activeCombos.length > 0 && (
              <span className="text-xs font-semibold text-on-surface-variant">
                Combos disponibles
              </span>
            )}
            {hasAnyDiscount && (
              <button
                type="button"
                onClick={handleClearAll}
                className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-error hover:bg-error/10"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quitar todo</span>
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
                        aria-label={`Quitar un ${combo.name}`}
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
                        aria-label={`Agregar otro ${combo.name}`}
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

      {/* Optional manual discount */}
      <div className="space-y-3 border-t border-surface-variant/20 pt-3">
        <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-high/80 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => handleModeChange('target')}
            className={`rounded-md py-1.5 transition-colors ${
              mode === 'target'
                ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Dejar en…
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('amount')}
            className={`rounded-md py-1.5 transition-colors ${
              mode === 'amount'
                ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Descontar monto
          </button>
        </div>

        <div>
          <label
            htmlFor="checkout-discount-amount"
            className="mb-1 block text-xs font-semibold text-on-surface-variant"
          >
            {mode === 'target'
              ? `Precio final deseado (base: ${CURRENCY_SYMBOL}${formatCatalogPrice(remainingSubtotal)})`
              : 'Descuento adicional'}
          </label>
          <input
            id="checkout-discount-amount"
            type="number"
            inputMode="numeric"
            min={0}
            max={remainingSubtotal}
            step={500}
            value={inputValue}
            placeholder={mode === 'target' ? String(remainingSubtotal) : '0'}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={(e) => commitDraft(e.currentTarget.value)}
            onKeyDown={handleKeyDown}
            className={`${FORM_CONTROL_CLASS} text-base font-bold tabular-nums`}
          />
          {errors.discount && (
            <p className="mt-1 text-xs font-medium text-error">{errors.discount}</p>
          )}
        </div>

        {/* Reason (required only when a manual discount is applied) */}
        {discount > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChange(discount, preset)}
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                    discountReason === preset
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-surface-variant/40 text-on-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div>
              <input
                id="checkout-discount-reason"
                type="text"
                aria-label="Motivo del descuento"
                maxLength={200}
                value={discountReason}
                onChange={(e) => onChange(discount, e.target.value)}
                placeholder="Motivo del descuento (obligatorio)"
                className={`${FORM_CONTROL_CLASS} text-base`}
              />
              {errors.discountReason && (
                <p className="mt-1 text-xs font-medium text-error">{errors.discountReason}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
