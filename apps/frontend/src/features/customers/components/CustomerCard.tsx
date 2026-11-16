import { Phone, Sparkles, User } from 'lucide-react';

import { CUSTOMERS_MESSAGES, RECURRENT_MIN_ORDERS } from '../customers.constants';
import type { CustomerListItem } from '../customers.types';
import { formatDate } from '../customers.utils';

type CustomerCardProps = {
  customer: CustomerListItem;
  isSelected: boolean;
  onSelect: (phone: string) => void;
};

export function CustomerCard({ customer, isSelected, onSelect }: Readonly<CustomerCardProps>) {
  const isRecurrent = customer.totalOrders >= RECURRENT_MIN_ORDERS;

  return (
    <button
      type="button"
      onClick={() => onSelect(customer.phone)}
      className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 active:scale-[0.99] ${
        isSelected
          ? 'bg-primary/5 border-primary shadow-sm ring-1 ring-primary'
          : 'bg-surface-container-lowest border-surface-variant/20 hover:border-surface-variant/40 shadow-sm'
      }`}
      data-testid={`customer-card-${customer.phone}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
            isRecurrent ? 'bg-tertiary/10 text-tertiary' : 'bg-primary/10 text-primary'
          }`}
        >
          <User className="w-5 h-5" />
        </div>

        <div className="flex flex-col min-w-0">
          <span className="font-bold text-sm text-on-surface truncate">
            {customer.name ?? CUSTOMERS_MESSAGES.noName}
          </span>
          <div className="flex items-center gap-1.5 text-xs text-on-surface-variant mt-0.5">
            <Phone className="w-3 h-3" />
            <span className="font-medium tracking-wide">+{customer.phone}</span>
          </div>
          <span className="text-[11px] text-on-surface-variant/70 mt-1">
            {CUSTOMERS_MESSAGES.lastOrder}:{' '}
            {formatDate(customer.lastOrderAt, CUSTOMERS_MESSAGES.noOrders)}
          </span>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1 shrink-0">
        {isRecurrent && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-tertiary/10 text-tertiary border border-tertiary/20">
            <Sparkles className="w-2.5 h-2.5" />
            {CUSTOMERS_MESSAGES.recurrent}
          </span>
        )}
        <span className="text-xs font-bold text-on-surface">
          {customer.totalOrders} {customer.totalOrders === 1 ? 'pedido' : 'pedidos'}
        </span>
      </div>
    </button>
  );
}
