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
      className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 active:scale-[0.98] ${
        isSelected
          ? 'bg-primary/5 border-primary/40 shadow-sm ring-1 ring-primary'
          : 'bg-surface-container-lowest border-surface-variant/25 hover:border-surface-variant/40 hover:shadow-sm'
      }`}
      data-testid={`customer-card-${customer.phone}`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border ${
            isRecurrent
              ? 'bg-tertiary/10 text-tertiary border-tertiary/20'
              : 'bg-primary/10 text-primary border-primary/20'
          }`}
        >
          <User className="w-5 h-5" aria-hidden="true" />
        </div>

        <div className="flex flex-col min-w-0">
          <span className="font-bold text-base text-on-surface truncate leading-tight">
            {customer.name ?? CUSTOMERS_MESSAGES.noName}
          </span>
          <div className="flex items-center gap-1.5 text-xs text-on-surface-variant font-medium mt-1 tabular-nums">
            <Phone className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden="true" />
            <span>+{customer.phone}</span>
          </div>
          <span className="text-[11px] text-on-surface-variant/70 mt-1 font-medium">
            {CUSTOMERS_MESSAGES.lastOrder}:{' '}
            {formatDate(customer.lastOrderAt, CUSTOMERS_MESSAGES.noOrders)}
          </span>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1.5 shrink-0">
        {isRecurrent && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-tertiary/10 text-tertiary border border-tertiary/20 uppercase tracking-wider">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            VIP
          </span>
        )}
        <span className="text-sm font-bold tabular-nums text-on-surface">
          {customer.totalOrders} {customer.totalOrders === 1 ? 'pedido' : 'pedidos'}
        </span>
      </div>
    </button>
  );
}
