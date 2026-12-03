import { CheckCircle2, ChevronRight, Clock, PackageCheck, Phone, User } from 'lucide-react';

import { CUSTOMERS_MESSAGES } from '../customers.constants';
import type { CustomerListItem } from '../customers.types';
import { formatDate, formatPhone } from '../customers.utils';

type CustomerCardProps = {
  customer: CustomerListItem;
  isSelected: boolean;
  onSelect: (phone: string) => void;
};

export function CustomerCard({ customer, isSelected, onSelect }: Readonly<CustomerCardProps>) {
  const paidLabel = `${customer.totalOrders} ${customer.totalOrders === 1 ? 'pagado' : 'pagados'}`;
  const deliveredLabel = `${customer.deliveredOrders} ${
    customer.deliveredOrders === 1 ? 'entregado' : 'entregados'
  }`;

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => onSelect(customer.phone)}
      className={`group flex w-full cursor-pointer flex-col gap-3 rounded-2xl border p-4 text-left transition-all active:scale-[0.99] ${
        isSelected
          ? 'border-primary/40 bg-primary/5 shadow-sm ring-1 ring-primary'
          : 'border-surface-variant/25 bg-surface-container-lowest hover:border-surface-variant/40 hover:shadow-sm'
      }`}
      data-testid={`customer-card-${customer.phone}`}
    >
      {/* Fila superior: identidad + Ver detalle */}
      <div className="flex w-full items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${
              isSelected
                ? 'border-primary/25 bg-primary/10 text-primary'
                : 'border-surface-variant/25 bg-surface-container-low text-on-surface-variant'
            }`}
          >
            <User className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-bold leading-tight text-on-surface">
              {customer.name ?? CUSTOMERS_MESSAGES.noName}
            </span>
            <span className="mt-1 flex items-center gap-1.5 text-xs font-medium tabular-nums text-on-surface-variant">
              <Phone className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
              <span>{formatPhone(customer.phone)}</span>
            </span>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-0.5 pt-0.5 text-xs font-medium text-on-surface-variant transition-colors group-hover:text-on-surface">
          <span>Ver detalle</span>
          <ChevronRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>

      {/* Fila inferior: pagados, entregados + último pedido */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-variant/15 pt-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
              customer.totalOrders > 0
                ? 'border-surface-variant/35 bg-surface-container-lowest text-on-surface'
                : 'border-surface-variant/25 bg-surface-container-low/70 text-on-surface-variant'
            }`}
          >
            <CheckCircle2
              className={`h-3 w-3 shrink-0 ${
                customer.totalOrders > 0 ? 'text-emerald-600' : 'text-on-surface-variant/60'
              }`}
              aria-hidden="true"
            />
            <span>{paidLabel}</span>
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
              customer.deliveredOrders > 0
                ? 'border-surface-variant/35 bg-surface-container-lowest text-on-surface'
                : 'border-surface-variant/25 bg-surface-container-low/70 text-on-surface-variant'
            }`}
          >
            <PackageCheck
              className={`h-3 w-3 shrink-0 ${
                customer.deliveredOrders > 0 ? 'text-primary' : 'text-on-surface-variant/60'
              }`}
              aria-hidden="true"
            />
            <span>{deliveredLabel}</span>
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-on-surface-variant/85">
          <Clock className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
          <span>{formatDate(customer.lastOrderAt, CUSTOMERS_MESSAGES.noOrders)}</span>
        </span>
      </div>
    </button>
  );
}
