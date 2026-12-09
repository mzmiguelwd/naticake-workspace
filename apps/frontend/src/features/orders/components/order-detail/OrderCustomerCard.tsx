import { Calendar, History, MapPin, Phone, User } from 'lucide-react';

import { formatDateTime } from '../../../../utils/date';
import { ORDER_DETAIL_MESSAGES as M } from '../../orders.constants';
import type { OrderDetail } from '../../orders.types';

const LABEL = 'text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant';

interface OrderCustomerCardProps {
  order: OrderDetail;
  customerLabel: string;
  /** When the sale was entered, if that is not its sale date. */
  enteredAt: string | null;
}

/** Customer, delivery method and dates of an order. */
export function OrderCustomerCard({
  order,
  customerLabel,
  enteredAt,
}: Readonly<OrderCustomerCardProps>) {
  return (
    <section className="space-y-3 rounded-xl border border-surface-variant/25 bg-surface-container-lowest p-4 text-sm shadow-sm">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant">
            <User className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className={LABEL}>{M.customer}</p>
            <p className="mt-0.5 truncate font-bold text-on-surface">{customerLabel}</p>
            {order.customerPhone && (
              <p className="mt-0.5 flex items-center gap-1.5 text-xs tabular-nums text-on-surface-variant">
                <Phone className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                <span>{order.customerPhone}</span>
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-surface-variant/20 pt-3 sm:border-t-0 sm:pt-0 sm:text-right">
          <p className={`flex items-center gap-1 sm:justify-end ${LABEL}`}>
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {M.deliveryMethod}
          </p>
          <p className="mt-0.5 font-bold text-on-surface">
            {M.deliveryMethods[order.deliveryMethod]}
          </p>
          <p className="mt-0.5 text-xs text-on-surface-variant">
            {formatDateTime(order.scheduledFor)}
          </p>
        </div>
      </div>

      <div
        className={`grid grid-cols-1 gap-3 border-t border-surface-variant/20 pt-3 ${
          enteredAt ? 'sm:grid-cols-2' : ''
        }`}
      >
        <div className="min-w-0">
          <p className={`flex items-center gap-1.5 ${LABEL}`}>
            <Calendar className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
            <span>{enteredAt ? M.saleDate : M.recorded}</span>
          </p>
          <p className="mt-0.5 text-xs font-semibold tabular-nums text-on-surface">
            {formatDateTime(order.createdAt)}
          </p>
        </div>

        {enteredAt && (
          <div className="min-w-0 sm:text-right">
            <p className={`flex items-center gap-1.5 sm:justify-end ${LABEL}`}>
              <History className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
              <span>{M.enteredInSystem}</span>
            </p>
            <p className="mt-0.5 text-xs font-semibold tabular-nums text-on-surface-variant">
              {formatDateTime(enteredAt)}
            </p>
          </div>
        )}
      </div>

      {(order.deliveryAddress || order.deliveryNotes) && (
        <div className="space-y-1 border-t border-surface-variant/20 pt-2.5 text-xs text-on-surface-variant">
          {order.deliveryAddress && (
            <p>
              <strong className="font-semibold text-on-surface">{M.address}</strong>{' '}
              {order.deliveryAddress}
            </p>
          )}
          {order.deliveryNotes && (
            <p>
              <strong className="font-semibold text-on-surface">{M.notes}</strong>{' '}
              {order.deliveryNotes}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
