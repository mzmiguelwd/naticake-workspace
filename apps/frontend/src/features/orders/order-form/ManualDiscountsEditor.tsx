import { Plus, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS } from '../../../components/ui/FormField';
import { formatCatalogPrice } from '../../catalog/catalog.utils';
import type { OrderDiscountEntry } from '../orders.types';
import { CURRENCY_SYMBOL } from '../../../utils/currency';
import {
  DISCOUNT_REASON_MAX_LENGTH,
  DISCOUNT_REASON_OPTIONS,
  ORDER_FORM_MESSAGES,
  OTHER_DISCOUNT_REASON,
} from './order-form.constants';

interface ManualDiscountsEditorProps {
  discounts: OrderDiscountEntry[];
  maxTotalDiscount: number;
  onChange: (next: OrderDiscountEntry[]) => void;
  disabled?: boolean;
  error?: string;
}

function mergeDiscountEntry(
  current: OrderDiscountEntry[],
  entry: OrderDiscountEntry,
): OrderDiscountEntry[] {
  const existingIndex = current.findIndex(
    (item) => item.reason.toLocaleLowerCase() === entry.reason.toLocaleLowerCase(),
  );

  if (existingIndex === -1) {
    return [...current, entry];
  }

  return current.map((item, index) =>
    index === existingIndex
      ? { ...item, amount: Math.round((item.amount + entry.amount) * 100) / 100 }
      : item,
  );
}

export function ManualDiscountsEditor({
  discounts,
  maxTotalDiscount,
  onChange,
  disabled = false,
  error,
}: Readonly<ManualDiscountsEditorProps>) {
  const [selectedPreset, setSelectedPreset] = useState<string>(DISCOUNT_REASON_OPTIONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const isOther = selectedPreset === OTHER_DISCOUNT_REASON;
  const currentTotal = discounts.reduce((sum, item) => sum + item.amount, 0);
  const remainingAvailable = Math.max(0, Math.round((maxTotalDiscount - currentTotal) * 100) / 100);

  const handleAdd = () => {
    setLocalError(null);

    const parsedAmount = Number(amountInput);
    if (!amountInput.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setLocalError(ORDER_FORM_MESSAGES.discounts.amountRequired);
      return;
    }

    if (parsedAmount > remainingAvailable) {
      setLocalError(
        ORDER_FORM_MESSAGES.discounts.amountAboveMax(
          `${CURRENCY_SYMBOL}${formatCatalogPrice(remainingAvailable)}`,
        ),
      );
      return;
    }

    const resolvedReason = isOther ? customReason.trim() : selectedPreset;
    if (!resolvedReason) {
      setLocalError(ORDER_FORM_MESSAGES.discounts.reasonRequired);
      return;
    }

    onChange(
      mergeDiscountEntry(discounts, {
        reason: resolvedReason,
        amount: Math.round(parsedAmount * 100) / 100,
      }),
    );

    setAmountInput('');
    if (isOther) setCustomReason('');
  };

  const handleRemove = (indexToRemove: number) => {
    setLocalError(null);
    onChange(discounts.filter((_, index) => index !== indexToRemove));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAdd();
    }
  };

  const displayError = localError || error;

  return (
    <div className="space-y-3">
      {/* Lista de descuentos agregados */}
      {discounts.length > 0 && (
        <ul className="space-y-1.5">
          {discounts.map((item, index) => (
            <li
              key={`${item.reason}-${index}`}
              className="flex items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 text-xs"
            >
              <span className="truncate font-semibold text-on-surface">{item.reason}</span>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-bold tabular-nums text-primary">
                  -{CURRENCY_SYMBOL}
                  {formatCatalogPrice(item.amount)}
                </span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleRemove(index)}
                  aria-label={ORDER_FORM_MESSAGES.discounts.remove(item.reason)}
                  className="flex h-6 w-6 items-center justify-center rounded-md text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error active:scale-95 disabled:opacity-40"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Selector de motivo */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-on-surface-variant">
            {ORDER_FORM_MESSAGES.discounts.addTitle}
          </p>
          <span className="text-[11px] font-medium tabular-nums text-on-surface-variant">
            {ORDER_FORM_MESSAGES.discounts.max(
              `${CURRENCY_SYMBOL}${formatCatalogPrice(remainingAvailable)}`,
            )}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DISCOUNT_REASON_OPTIONS.map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={disabled}
              onClick={() => {
                setSelectedPreset(preset);
                setLocalError(null);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                selectedPreset === preset
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-surface-variant/40 text-on-surface-variant hover:bg-surface-container-low'
              }`}
            >
              {preset}
            </button>
          ))}
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setSelectedPreset(OTHER_DISCOUNT_REASON);
              setLocalError(null);
            }}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              isOther
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-surface-variant/40 text-on-surface-variant hover:bg-surface-container-low'
            }`}
          >
            {OTHER_DISCOUNT_REASON}
          </button>
        </div>

        {isOther && (
          <input
            type="text"
            aria-label={ORDER_FORM_MESSAGES.discounts.customReasonLabel}
            maxLength={DISCOUNT_REASON_MAX_LENGTH}
            disabled={disabled}
            value={customReason}
            onChange={(e) => {
              setCustomReason(e.target.value);
              setLocalError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder={ORDER_FORM_MESSAGES.discounts.customReasonPlaceholder}
            className={`${FORM_CONTROL_CLASS} text-base`}
          />
        )}

        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-on-surface-variant"
            >
              {CURRENCY_SYMBOL}
            </span>
            <input
              id="checkout-discount-amount"
              type="number"
              inputMode="numeric"
              min={0}
              max={remainingAvailable}
              step={500}
              disabled={disabled || remainingAvailable <= 0}
              value={amountInput}
              placeholder="0"
              aria-label={ORDER_FORM_MESSAGES.discounts.amountLabel}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setLocalError(null);
              }}
              onKeyDown={handleKeyDown}
              className={`${FORM_CONTROL_CLASS} h-11 w-full min-w-0 pl-8 text-base font-bold tabular-nums placeholder:font-normal placeholder:text-on-surface-variant/50`}
            />
          </div>
          <Button
            type="button"
            variant="soft"
            icon={Plus}
            disabled={disabled || remainingAvailable <= 0}
            onClick={handleAdd}
            className="h-11 shrink-0 px-3.5"
          >
            {ORDER_FORM_MESSAGES.discounts.add}
          </Button>
        </div>

        {displayError && <p className="text-xs font-medium text-error">{displayError}</p>}
      </div>
    </div>
  );
}
