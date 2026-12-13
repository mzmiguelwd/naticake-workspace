import { useState } from 'react';
import {
  Banknote,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Trash2,
  type LucideIcon,
} from 'lucide-react';

import { InlineAlert } from '../../../../components/ui/InlineAlert';
import { formatCurrency } from '../../../../utils/currency';
import type { PaymentEntry, PaymentMethod } from '../../../orders/orders.types';
import { CURRENCY_SYMBOL } from '../../../../utils/currency';
import { CHECKOUT_MESSAGES } from '../../pos.constants';

interface CheckoutPaymentProps {
  total: number;
  payments: PaymentEntry[];
  isUnpaid?: boolean;
  showHeader?: boolean;
  onChange: (payments: PaymentEntry[]) => void;
  onUnpaidChange?: (isUnpaid: boolean) => void;
}

const PAYMENT_METHODS: {
  id: Exclude<PaymentMethod, 'UNSPECIFIED'>;
  icon: LucideIcon;
  label: string;
}[] = [
  { id: 'CASH', icon: Banknote, label: CHECKOUT_MESSAGES.payment.methods.CASH },
  { id: 'BANK_TRANSFER', icon: Building2, label: CHECKOUT_MESSAGES.payment.methods.BANK_TRANSFER },
  { id: 'CARD', icon: CreditCard, label: CHECKOUT_MESSAGES.payment.methods.CARD },
];

const METHOD_MAP = Object.fromEntries(PAYMENT_METHODS.map((item) => [item.id, item])) as Record<
  Exclude<PaymentMethod, 'UNSPECIFIED'>,
  (typeof PAYMENT_METHODS)[number]
>;

export function CheckoutPayment({
  total,
  payments,
  isUnpaid = false,
  showHeader = true,
  onChange,
  onUnpaidChange,
}: Readonly<CheckoutPaymentProps>) {
  const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const balance = Math.max(0, total - totalPaid);
  const overpayment = Math.max(0, totalPaid - total);

  const [draft, setDraft] = useState<{ forBalance: number; value: string } | null>(null);
  const [showMethodPicker, setShowMethodPicker] = useState(false);

  const defaultInputValue = balance > 0 ? balance.toString() : '';
  const inputValue = draft?.forBalance === balance ? draft.value : defaultInputValue;

  const hasQuickMode = Boolean(onUnpaidChange);
  const isDefaultUnspecified = hasQuickMode && !isUnpaid && payments.length === 0;
  const shouldShowMethodForm =
    !isUnpaid && balance > 0 && (!hasQuickMode || showMethodPicker || payments.length > 0);

  const handleAddPayment = (method: PaymentMethod) => {
    const amount = Number(inputValue);
    if (amount <= 0) return;

    const finalAmount = Math.min(amount, balance);
    onUnpaidChange?.(false);
    onChange([...payments, { method, amount: finalAmount }]);
    setDraft(null);
  };

  const handleRemovePayment = (index: number) => {
    const nextPayments = payments.filter((_, i) => i !== index);
    onChange(nextPayments);
    setDraft(null);
  };

  const handleSelectPaid = () => {
    onUnpaidChange?.(false);
    setDraft(null);
  };

  const handleSelectUnpaid = () => {
    onUnpaidChange?.(true);
    onChange([]);
    setShowMethodPicker(false);
    setDraft(null);
  };

  return (
    <div className={showHeader ? 'border-t border-surface-variant/30 pt-5' : ''}>
      {showHeader && (
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-sm font-bold text-on-surface">{CHECKOUT_MESSAGES.payment.title}</h3>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              {CHECKOUT_MESSAGES.payment.totalToPay}
            </p>
            <p className="text-lg font-black leading-none tabular-nums text-primary">
              {formatCurrency(total)}
            </p>
          </div>
        </div>
      )}

      {/* Compact segmented control for quick POS checkout */}
      {hasQuickMode && (
        <div className="mb-3">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-container-high/70 p-1">
            <button
              type="button"
              onClick={handleSelectPaid}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all active:scale-[0.98] ${
                !isUnpaid
                  ? 'bg-surface-container-lowest text-tertiary shadow-sm ring-1 ring-tertiary/25'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{CHECKOUT_MESSAGES.payment.paid}</span>
            </button>

            <button
              type="button"
              onClick={handleSelectUnpaid}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all active:scale-[0.98] ${
                isUnpaid
                  ? 'bg-surface-container-lowest text-error shadow-sm ring-1 ring-error/25'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{CHECKOUT_MESSAGES.payment.pending}</span>
            </button>
          </div>

          {isDefaultUnspecified && !showMethodPicker && (
            <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
              <p className="text-xs text-on-surface-variant">
                {CHECKOUT_MESSAGES.payment.methodUnspecified}
              </p>
              <button
                type="button"
                onClick={() => setShowMethodPicker(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary transition-opacity hover:opacity-80 active:scale-95"
              >
                <span>{CHECKOUT_MESSAGES.payment.specifyMethod}</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {isUnpaid && (
            <p className="mt-2.5 px-1 text-xs text-on-surface-variant">
              {CHECKOUT_MESSAGES.payment.pendingNote}
            </p>
          )}
        </div>
      )}

      {payments.length > 0 && (
        <div className="mb-3 space-y-2">
          {payments.map((payment, index) => {
            const config =
              payment.method === 'UNSPECIFIED'
                ? { icon: CheckCircle2, label: CHECKOUT_MESSAGES.payment.unspecified }
                : METHOD_MAP[payment.method];
            const Icon = config.icon;

            return (
              <div
                key={`${payment.method}-${index}`}
                className="flex items-center justify-between rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3 py-2.5 shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-on-surface">
                    {config.label}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-black tabular-nums text-on-surface">
                    {formatCurrency(payment.amount)}
                  </span>
                  <button
                    type="button"
                    aria-label={CHECKOUT_MESSAGES.payment.removePayment(config.label)}
                    onClick={() => handleRemovePayment(index)}
                    className="rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error active:scale-95"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="flex items-center justify-between px-1 pt-1">
            <span className="text-xs font-bold text-on-surface-variant">
              {CHECKOUT_MESSAGES.payment.balance}
            </span>
            <span
              className={`text-sm font-black tabular-nums ${
                balance === 0 ? 'text-on-surface-variant' : 'text-primary'
              }`}
            >
              {formatCurrency(balance)}
            </span>
          </div>

          {overpayment > 0 && (
            <InlineAlert
              message={CHECKOUT_MESSAGES.payment.overpaid(formatCurrency(overpayment))}
              className="p-3 text-xs"
            />
          )}
        </div>
      )}

      {shouldShowMethodForm && (
        <div className="rounded-xl border border-surface-variant/30 bg-surface-container-lowest p-3.5 shadow-sm animate-in fade-in">
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="checkout-payment-amount"
              className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant"
            >
              {CHECKOUT_MESSAGES.payment.amountToPay}
            </label>
            {isDefaultUnspecified && (
              <button
                type="button"
                onClick={() => setShowMethodPicker(false)}
                className="text-[11px] font-semibold text-on-surface-variant hover:text-on-surface"
              >
                {CHECKOUT_MESSAGES.payment.hide}
              </button>
            )}
          </div>

          <div className="relative mb-3">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-medium text-on-surface-variant"
            >
              {CURRENCY_SYMBOL}
            </span>
            <input
              id="checkout-payment-amount"
              inputMode="numeric"
              type="number"
              min="1"
              max={balance}
              value={inputValue}
              onChange={(e) => setDraft({ forBalance: balance, value: e.target.value })}
              className="w-full rounded-xl border border-surface-variant/40 bg-surface py-2.5 pl-8 pr-3 text-base font-bold tabular-nums text-on-surface shadow-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_METHODS.map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                type="button"
                disabled={!inputValue || Number(inputValue) <= 0}
                onClick={() => handleAddPayment(id)}
                className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-surface-variant/30 bg-surface px-2 py-2.5 text-on-surface-variant transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-95 disabled:scale-100 disabled:opacity-50"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="w-full truncate text-center text-[10px] font-bold uppercase tracking-wider">
                  {label}
                </span>
              </button>
            ))}
          </div>

          {!hasQuickMode && (
            <button
              type="button"
              disabled={!inputValue || Number(inputValue) <= 0}
              onClick={() => handleAddPayment('UNSPECIFIED')}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-surface-variant/40 bg-surface px-3 py-2 text-xs font-semibold text-on-surface-variant transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-[0.99] disabled:scale-100 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{CHECKOUT_MESSAGES.payment.withoutMethod}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
