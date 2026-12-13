import { Package } from 'lucide-react';

import { formatCurrency } from '../../../../utils/currency';
import { ORDER_DETAIL_MESSAGES as M } from '../../orders.constants';
import type { OrderDetail } from '../../orders.types';

const ROW = 'flex items-center justify-between text-xs text-on-surface-variant';

interface OrderItemsCardProps {
  order: OrderDetail;
  confirmedPaid: number;
  balance: number;
}

/** Products and, for users who see money, the breakdown down to the pending balance. */
export function OrderItemsCard({ order, confirmedPaid, balance }: Readonly<OrderItemsCardProps>) {
  const hasDiscount = order.discount !== undefined && order.discount > 0;
  const isOpen = order.status !== 'CANCELLED';

  return (
    <section>
      <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-on-surface">
        <Package className="h-4 w-4 text-primary" aria-hidden="true" /> {M.products}
      </h3>
      <ul className="flex flex-col gap-3 rounded-xl border border-surface-variant/25 bg-surface-container-lowest p-4 text-sm">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-2">
            <span className="flex items-start gap-2.5">
              <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold tabular-nums text-primary">
                {item.quantity}x
              </span>
              <span className="mt-0.5 font-medium text-on-surface">{item.name}</span>
            </span>
            {item.lineTotal !== undefined && (
              <span className="mt-0.5 shrink-0 font-bold tabular-nums text-on-surface">
                {formatCurrency(item.lineTotal)}
              </span>
            )}
          </li>
        ))}

        {order.total !== undefined && (
          <li className="mt-2 space-y-1.5 border-t border-surface-variant/20 pt-3 tabular-nums">
            {hasDiscount && order.subtotal !== undefined && (
              <div className={ROW}>
                <span>{M.subtotal}</span>
                <span className="font-semibold text-on-surface">
                  {formatCurrency(order.subtotal)}
                </span>
              </div>
            )}
            {hasDiscount && (
              <div className="flex items-center justify-between gap-2 text-xs text-primary">
                <span className="truncate font-semibold">{M.discount(order.discountReason)}</span>
                <span className="shrink-0 font-bold">-{formatCurrency(order.discount ?? 0)}</span>
              </div>
            )}
            {order.deliveryFee !== undefined && order.deliveryFee > 0 && (
              <div className={ROW}>
                <span>{M.deliveryFee}</span>
                <span className="font-semibold text-on-surface">
                  {formatCurrency(order.deliveryFee)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between text-base font-black text-on-surface">
              <span>{M.total}</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
            {order.payments && (
              <>
                <div className={ROW}>
                  <span>{M.paid}</span>
                  <span className="font-semibold text-on-surface">
                    {formatCurrency(confirmedPaid)}
                  </span>
                </div>
                {isOpen && (
                  <div className={ROW}>
                    <span>{M.balance}</span>
                    <span
                      className={`font-bold ${balance > 0 ? 'text-primary' : 'text-on-surface-variant'}`}
                    >
                      {formatCurrency(balance)}
                    </span>
                  </div>
                )}
              </>
            )}
          </li>
        )}
      </ul>
    </section>
  );
}
