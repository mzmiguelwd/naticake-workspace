import { Sparkles, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';

import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { CURRENCY_SYMBOL } from '../../pos.constants';
import { FORM_CONTROL_CLASS } from '../../../../components/ui/FormField';
import { useCombos } from '../../../combos/combos.hooks';
import type { ComboItem } from '../../../combos/combos.types';

type DiscountMode = 'amount' | 'target';

const QUICK_REASONS = ['Combo', 'Cliente frecuente', 'Ajuste especial'];

interface CheckoutDiscountProps {
  subtotal: number;
  discount: number;
  discountReason: string;
  onChange: (discount: number, reason: string) => void;
  errors: Record<string, string>;
}

function computeCommittedDiscount(raw: string, mode: DiscountMode, subtotal: number): number {
  const parsed = Number(raw);
  if (!raw.trim() || !Number.isFinite(parsed) || parsed < 0) return 0;

  if (mode === 'target') {
    if (parsed >= subtotal) return 0;
    return Math.max(0, subtotal - parsed);
  }

  if (parsed <= 0) return 0;
  return Math.min(parsed, subtotal);
}

export function CheckoutDiscount({
  subtotal,
  discount,
  discountReason,
  onChange,
  errors,
}: Readonly<CheckoutDiscountProps>) {
  const [mode, setMode] = useState<DiscountMode>('target');
  const [draft, setDraft] = useState<string | null>(null);
  const { combos: activeCombos } = useCombos(true);

  const targetPrice = Math.max(0, subtotal - discount);

  let committedValue = '';
  if (discount > 0) {
    committedValue = String(mode === 'target' ? targetPrice : discount);
  }

  const inputValue = draft ?? committedValue;

  const commitDraft = (raw: string) => {
    setDraft(null);
    const nextDiscount = computeCommittedDiscount(raw, mode, subtotal);
    onChange(nextDiscount, nextDiscount > 0 ? discountReason : '');
  };

  const handleModeChange = (nextMode: DiscountMode) => {
    if (draft !== null) commitDraft(draft);
    setMode(nextMode);
  };

  const handleToggleCombo = (combo: ComboItem) => {
    setDraft(null);
    const isActive = discount === combo.discountAmount && discountReason === combo.name;
    if (isActive) {
      onChange(0, '');
      return;
    }
    if (subtotal <= combo.discountAmount) return;
    onChange(combo.discountAmount, combo.name);
  };

  const handleClear = () => {
    setDraft(null);
    onChange(0, '');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitDraft(e.currentTarget.value);
      e.currentTarget.blur();
    }
  };

  return (
    <div className="space-y-3">
      {/* Quick combo shortcuts and clear action */}
      {(activeCombos.length > 0 || discount > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {activeCombos.map((combo) => {
              const isSelected = discount === combo.discountAmount && discountReason === combo.name;
              return (
                <button
                  key={combo.id}
                  type="button"
                  onClick={() => handleToggleCombo(combo)}
                  disabled={subtotal <= combo.discountAmount}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 disabled:opacity-40 ${
                    isSelected
                      ? 'border-primary bg-primary text-on-primary shadow-sm'
                      : 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/15'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {combo.name} (-{CURRENCY_SYMBOL}
                    {formatCatalogPrice(combo.discountAmount)})
                  </span>
                </button>
              );
            })}
          </div>

          {discount > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-error hover:bg-error/10"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Quitar</span>
            </button>
          )}
        </div>
      )}

      {/* Mode toggle: target price vs direct discount amount */}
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

      {/* Numeric input (commits on blur or Enter) */}
      <div>
        <label
          htmlFor="checkout-discount-amount"
          className="mb-1 block text-xs font-semibold text-on-surface-variant"
        >
          {mode === 'target'
            ? `Precio final deseado (subtotal: ${CURRENCY_SYMBOL}${formatCatalogPrice(subtotal)})`
            : 'Valor a descontar'}
        </label>
        <input
          id="checkout-discount-amount"
          type="number"
          inputMode="numeric"
          min={0}
          max={subtotal}
          step={500}
          value={inputValue}
          placeholder={mode === 'target' ? String(subtotal) : '0'}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commitDraft(e.currentTarget.value)}
          onKeyDown={handleKeyDown}
          className={`${FORM_CONTROL_CLASS} font-bold tabular-nums`}
        />
        {errors.discount && (
          <p className="mt-1 text-xs font-medium text-error">{errors.discount}</p>
        )}
      </div>

      {/* Reason (required when a discount is applied) */}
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
              className={FORM_CONTROL_CLASS}
            />
            {errors.discountReason && (
              <p className="mt-1 text-xs font-medium text-error">{errors.discountReason}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
