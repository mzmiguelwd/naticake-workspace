import { CreditCard, User } from 'lucide-react';

import { formatCurrency } from '../../../../utils/currency';
import { formatDateTime } from '../../../../utils/date';
import {
  ORDER_DETAIL_MESSAGES as M,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../../orders.constants';
import type { OrderPayment } from '../../orders.types';

/** Every payment of the order, with its method, status, who confirmed it and the reference. */
export function OrderPaymentsList({ payments }: Readonly<{ payments: OrderPayment[] }>) {
  return (
    <section>
      <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-on-surface">
        <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" /> {M.payments}
      </h3>
      {payments.length === 0 ? (
        <p className="rounded-xl border border-surface-variant/25 bg-surface-container-lowest px-4 py-3 text-xs text-on-surface-variant">
          {M.noPayments}
        </p>
      ) : (
        <ul className="flex flex-col gap-2 text-sm">
          {payments.map((payment) => (
            <li
              key={payment.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-surface-variant/25 bg-surface-container-lowest px-4 py-3"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-semibold text-on-surface">
                  {PAYMENT_METHOD_LABELS[payment.method]}{' '}
                  <span className="text-xs font-normal text-on-surface-variant">
                    · {PAYMENT_STATUS_LABELS[payment.status]}
                  </span>
                </p>
                <p className="text-xs text-on-surface-variant">
                  {formatDateTime(payment.confirmedAt ?? payment.createdAt)}
                </p>
                {payment.confirmedBy && (
                  <p className="flex items-center gap-1 text-xs text-on-surface-variant">
                    <User className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{payment.confirmedBy.name}</span>
                  </p>
                )}
                {payment.reference && (
                  <p className="text-xs text-on-surface-variant/80">
                    {M.reference(payment.reference)}
                  </p>
                )}
              </div>
              <span className="shrink-0 font-bold tabular-nums text-on-surface">
                {formatCurrency(payment.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
