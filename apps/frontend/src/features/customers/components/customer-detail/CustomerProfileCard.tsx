import { CalendarDays, Pencil, Phone, User, X } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { CUSTOMERS_MESSAGES as M } from '../../customers.constants';
import type { CustomerDetail } from '../../customers.types';
import { formatDate, formatPhone } from '../../customers.utils';

interface CustomerProfileCardProps {
  customer: CustomerDetail;
  canEdit: boolean;
  onEdit: () => void;
  onClose: () => void;
}

/** Name, phone, first and last order; edit and close (close only on desktop). */
export function CustomerProfileCard({
  customer,
  canEdit,
  onEdit,
  onClose,
}: Readonly<CustomerProfileCardProps>) {
  return (
    <div className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-surface-variant/25 bg-surface-container-low text-on-surface-variant sm:h-14 sm:w-14">
            <User className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="wrap-break-word font-display text-lg font-bold leading-tight text-on-surface">
              {customer.name ?? M.noName}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium tabular-nums text-on-surface-variant">
              <Phone className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
              <span>{formatPhone(customer.phone)}</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {canEdit && (
            <Button size="sm" variant="secondary" icon={Pencil} onClick={onEdit}>
              {M.edit}
            </Button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="hidden rounded-full p-2 text-on-surface-variant/60 transition-colors hover:bg-surface-variant/20 hover:text-on-surface active:scale-95 lg:inline-flex"
            aria-label={M.closeDetail}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2 border-t border-surface-variant/20 pt-3.5 text-xs text-on-surface-variant">
        <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-5">
          <span>
            <strong className="font-semibold text-on-surface">{M.firstOrder}:</strong>{' '}
            {formatDate(customer.firstOrderAt)}
          </span>
          <span>
            <strong className="font-semibold text-on-surface">{M.lastOrder}:</strong>{' '}
            {formatDate(customer.lastOrderAt)}
          </span>
        </div>
      </div>
    </div>
  );
}
