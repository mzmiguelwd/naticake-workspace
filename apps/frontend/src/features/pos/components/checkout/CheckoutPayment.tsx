import { useState } from 'react';
import { Banknote, CreditCard, Smartphone, Building2, Trash2, type LucideIcon } from 'lucide-react';
import { CURRENCY_SYMBOL } from '../../pos.constants';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';

export type PaymentMethod = 'BANK_TRANSFER' | 'NEQUI' | 'CARD' | 'CASH';

export interface PaymentEntry {
  method: PaymentMethod;
  amount: number;
}

interface CheckoutPaymentProps {
  total: number;
  payments: PaymentEntry[];
  onChange: (payments: PaymentEntry[]) => void;
}

const METHOD_CONFIG: Record<PaymentMethod, { icon: LucideIcon; label: string; color: string }> = {
  CASH: {
    icon: Banknote,
    label: 'Efectivo',
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  },
  NEQUI: {
    icon: Smartphone,
    label: 'Nequi',
    color: 'text-purple-700 bg-purple-50 border-purple-200',
  },
  BANK_TRANSFER: {
    icon: Building2,
    label: 'Transf.',
    color: 'text-blue-600 bg-blue-50 border-blue-200',
  },
  CARD: {
    icon: CreditCard,
    label: 'Tarjeta',
    color: 'text-slate-700 bg-slate-50 border-slate-200',
  },
};

export function CheckoutPayment({ total, payments, onChange }: Readonly<CheckoutPaymentProps>) {
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const balance = Math.max(0, total - totalPaid);

  const [inputValue, setInputValue] = useState<string>(balance > 0 ? balance.toString() : '');

  const handleAddPayment = (method: PaymentMethod) => {
    const amount = Number(inputValue);
    if (amount > 0) {
      const finalAmount = amount > balance ? balance : amount;
      onChange([...payments, { method, amount: finalAmount }]);

      const nextBalance = balance - finalAmount;
      setInputValue(nextBalance > 0 ? nextBalance.toString() : '');
    }
  };

  const handleRemovePayment = (index: number) => {
    const removedPayment = payments[index];
    onChange(payments.filter((_, i) => i !== index));

    const nextBalance = balance + removedPayment.amount;
    setInputValue(nextBalance.toString());
  };

  return (
    <div className="border-t border-surface-variant/30 pt-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-on-surface">Pagos y Abonos</h3>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            Total a pagar
          </p>
          <p className="text-lg font-black leading-none text-primary">
            {CURRENCY_SYMBOL}
            {formatCatalogPrice(total)}
          </p>
        </div>
      </div>

      {payments.length > 0 && (
        <div className="mb-4 space-y-2">
          {payments.map((payment, idx) => {
            const config = METHOD_CONFIG[payment.method];
            const Icon = config.icon;
            return (
              <div
                key={idx}
                className={`flex items-center justify-between rounded-xl border p-2.5 ${config.color}`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 opacity-80" />
                  <span className="text-xs font-bold uppercase tracking-wider">{config.label}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-black">
                    {CURRENCY_SYMBOL}
                    {formatCatalogPrice(payment.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemovePayment(idx)}
                    className="rounded-md p-1 text-error transition-colors hover:bg-black/10 active:scale-95"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="flex items-center justify-between px-1 pt-2">
            <span className="text-xs font-bold text-on-surface-variant">Saldo pendiente:</span>
            <span
              className={`text-sm font-black ${balance === 0 ? 'text-emerald-600' : 'text-error'}`}
            >
              {CURRENCY_SYMBOL}
              {formatCatalogPrice(balance)}
            </span>
          </div>
        </div>
      )}

      {balance > 0 && (
        <div className="animate-in fade-in rounded-xl border border-surface-variant/40 bg-surface-container-lowest p-3 shadow-sm">
          <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
            Monto a abonar
          </label>
          <div className="relative mb-3">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 font-medium text-on-surface-variant">
              {CURRENCY_SYMBOL}
            </span>
            <input
              type="number"
              min="1"
              max={balance}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-full rounded-lg border border-surface-variant/40 bg-surface py-2 pl-8 pr-3 text-sm font-bold text-on-surface shadow-sm focus:border-primary focus:outline-none"
            />
          </div>

          <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
            Seleccionar método de pago
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {(
              Object.entries(METHOD_CONFIG) as [
                PaymentMethod,
                (typeof METHOD_CONFIG)[PaymentMethod],
              ][]
            ).map(([method, config]) => (
              <button
                key={method}
                type="button"
                disabled={!inputValue || Number(inputValue) <= 0}
                onClick={() => handleAddPayment(method)}
                className="flex flex-col items-center justify-center gap-1 rounded-lg border border-surface-variant/40 bg-surface p-2 transition-all hover:bg-surface-variant/20 active:scale-95 disabled:scale-100 disabled:opacity-50"
              >
                <config.icon className="h-4 w-4 text-on-surface-variant" />
                <span className="w-full truncate text-center text-[9px] font-bold uppercase tracking-tighter text-on-surface-variant">
                  {config.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
