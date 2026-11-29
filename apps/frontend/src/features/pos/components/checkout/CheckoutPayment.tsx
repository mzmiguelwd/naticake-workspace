import { useState } from 'react';
import { Banknote, Building2, CreditCard, Trash2, type LucideIcon } from 'lucide-react';

import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import { CURRENCY_SYMBOL } from '../../pos.constants';
import type { PaymentMethod, PaymentEntry } from '../../../orders/orders.types';
import { InlineAlert } from '../../../../components/ui/InlineAlert';

interface CheckoutPaymentProps {
  total: number;
  payments: PaymentEntry[];
  onChange: (payments: PaymentEntry[]) => void;
}

const PAYMENT_METHODS: { id: PaymentMethod; icon: LucideIcon; label: string }[] = [
  { id: 'CASH', icon: Banknote, label: 'Efectivo' },
  { id: 'BANK_TRANSFER', icon: Building2, label: 'Transf.' },
  { id: 'CARD', icon: CreditCard, label: 'Tarjeta' },
];

const METHOD_MAP = Object.fromEntries(PAYMENT_METHODS.map((item) => [item.id, item])) as Record<
  PaymentMethod,
  (typeof PAYMENT_METHODS)[number]
>;

export function CheckoutPayment({ total, payments, onChange }: Readonly<CheckoutPaymentProps>) {
  const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const balance = Math.max(0, total - totalPaid);
  const overpayment = Math.max(0, totalPaid - total);

  const [draft, setDraft] = useState<{ forBalance: number; value: string } | null>(null);
  const defaultInputValue = balance > 0 ? balance.toString() : '';
  const inputValue = draft?.forBalance === balance ? draft.value : defaultInputValue;

  const handleAddPayment = (method: PaymentMethod) => {
    const amount = Number(inputValue);
    if (amount <= 0) return;

    const finalAmount = Math.min(amount, balance);
    onChange([...payments, { method, amount: finalAmount }]);
    setDraft(null);
  };

  const handleRemovePayment = (index: number) => {
    onChange(payments.filter((_, i) => i !== index));
    setDraft(null);
  };

  return (
    <div className="border-t border-surface-variant/30 pt-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-on-surface">Pagos y abonos</h3>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Total a pagar
          </p>
          <p className="text-lg font-black leading-none tabular-nums text-primary">
            {CURRENCY_SYMBOL}
            {formatCatalogPrice(total)}
          </p>
        </div>
      </div>

      {payments.length > 0 && (
        <div className="mb-4 space-y-2">
          {payments.map((payment, index) => {
            const config = METHOD_MAP[payment.method];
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
                    {CURRENCY_SYMBOL}
                    {formatCatalogPrice(payment.amount)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Eliminar pago de ${config.label}`}
                    onClick={() => handleRemovePayment(index)}
                    className="rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error active:scale-95"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="flex items-center justify-between px-1 pt-2">
            <span className="text-xs font-bold text-on-surface-variant">Saldo pendiente:</span>
            <span
              className={`text-sm font-black tabular-nums ${
                balance === 0 ? 'text-tertiary' : 'text-error'
              }`}
            >
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(balance)}
            </span>
          </div>

          {overpayment > 0 && (
            <InlineAlert
              message={`Los pagos registrados superan el total por ${CURRENCY_SYMBOL}${formatCatalogPrice(overpayment)}. Elimina y vuelve a agregar el pago.`}
              className="p-3 text-xs"
            />
          )}
        </div>
      )}

      {balance > 0 && (
        <div className="rounded-xl border border-surface-variant/30 bg-surface-container-lowest p-3.5 shadow-sm animate-in fade-in">
          <label
            htmlFor="checkout-payment-amount"
            className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-on-surface-variant"
          >
            Monto a abonar
          </label>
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
              className="w-full rounded-xl border border-surface-variant/40 bg-surface py-2.5 pl-8 pr-3 text-base font-bold tabular-nums text-on-surface shadow-sm focus:border-primary focus:outline-none "
            />
          </div>

          <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
            Seleccionar método de pago
          </p>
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
        </div>
      )}
    </div>
  );
}
