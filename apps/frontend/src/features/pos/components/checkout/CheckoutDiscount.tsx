import { Sparkles, X } from 'lucide-react';
import { useState } from 'react';

import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { CURRENCY_SYMBOL } from '../../pos.constants';

type DiscountMode = 'amount' | 'target';

const COMBO_DISCOUNT = 1000;
const QUICK_REASONS = ['Combo', 'Cliente frecuente', 'Ajuste especial'];

interface CheckoutDiscountProps {
  subtotal: number;
  discount: number;
  discountReason: string;
  onChange: (discount: number, reason: string) => void;
  errors: Record<string, string>;
}

export function CheckoutDiscount({
  subtotal,
  discount,
  discountReason,
  onChange,
  errors,
}: Readonly<CheckoutDiscountProps>) {
  const [mode, setMode] = useState<DiscountMode>('target');

  const isComboActive = discount === COMBO_DISCOUNT && discountReason === 'Combo';
  const targetPrice = Math.max(0, subtotal - discount);

  const handleToggleCombo = () => {
    if (isComboActive) {
      onChange(0, '');
      return;
    }
    if (subtotal <= COMBO_DISCOUNT) return;
    onChange(COMBO_DISCOUNT, 'Combo');
  };

  const handleAmountChange = (raw: string) => {
    const parsed = Number(raw);
    if (!raw.trim() || !Number.isFinite(parsed) || parsed <= 0) {
      onChange(0, '');
      return;
    }
    onChange(Math.min(parsed, subtotal), discountReason);
  };

  const handleTargetPriceChange = (raw: string) => {
    const parsed = Number(raw);
    if (!raw.trim() || !Number.isFinite(parsed) || parsed >= subtotal) {
      onChange(0, '');
      return;
    }
    const computedDiscount = Math.max(0, subtotal - Math.max(0, parsed));
    onChange(computedDiscount, discountReason);
  };

  let inputValue: number | string = '';
  if (discount > 0) {
    inputValue = mode === 'target' ? targetPrice : discount;
  }

  return (
    <div className="space-y-3">
      {/* Atajo rápido de combo + limpiar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleToggleCombo}
          disabled={subtotal <= COMBO_DISCOUNT}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 disabled:opacity-40 ${
            isComboActive
              ? 'border-primary bg-primary text-on-primary shadow-sm'
              : 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/15'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Combo (-{CURRENCY_SYMBOL}1.000)</span>
        </button>

        {discount > 0 && (
          <button
            type="button"
            onClick={() => onChange(0, '')}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-error hover:bg-error/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quitar</span>
          </button>
        )}
      </div>

      {/* Selector de modo: Dejar en... vs Descuento directo */}
      <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-surface-variant/20 p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => setMode('target')}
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
          onClick={() => setMode('amount')}
          className={`rounded-md py-1.5 transition-colors ${
            mode === 'amount'
              ? 'bg-surface-container-lowest text-on-surface shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Descontar monto
        </button>
      </div>

      {/* Input numérico */}
      <div>
        <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
          {mode === 'target'
            ? `Precio final deseado (Subtotal: ${CURRENCY_SYMBOL}${formatCatalogPrice(subtotal)})`
            : 'Valor a descontar'}
        </label>
        <input
          type="number"
          min={0}
          max={subtotal}
          step={500}
          value={inputValue}
          placeholder={mode === 'target' ? String(subtotal) : '0'}
          onChange={(e) =>
            mode === 'target'
              ? handleTargetPriceChange(e.target.value)
              : handleAmountChange(e.target.value)
          }
          className="w-full rounded-xl border border-surface-variant/40 bg-surface px-3 py-2 text-sm font-bold text-on-surface tabular-nums focus:border-primary focus:outline-none"
        />
        {errors.discount && (
          <p className="mt-1 text-xs font-medium text-error">{errors.discount}</p>
        )}
      </div>

      {/* Motivo (requerido si hay descuento) */}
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
                    : 'border-surface-variant/40 text-on-surface-variant hover:bg-surface-variant/15'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div>
            <input
              type="text"
              maxLength={200}
              value={discountReason}
              onChange={(e) => onChange(discount, e.target.value)}
              placeholder="Motivo del descuento (obligatorio)"
              className="w-full rounded-xl border border-surface-variant/40 bg-surface px-3 py-2 text-xs text-on-surface focus:border-primary focus:outline-none"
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
