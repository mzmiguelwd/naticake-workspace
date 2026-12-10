import { ShoppingBag } from 'lucide-react';

import { formatCurrency } from '../../../utils/currency';
import { EVENTS_MESSAGES } from '../events.constants';
import type { EventItem } from '../events.types';

const M = EVENTS_MESSAGES.detail;
const CARD =
  'rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 shadow-sm';
const LABEL = 'text-[11px] font-bold uppercase tracking-wider text-on-surface-variant';
const VALUE = 'mt-1 text-xl font-black tabular-nums';

/** Orders of the event and, for users who see money, sold, collected and pending. */
export function EventSummaryCards({
  event,
  showFinancials,
}: Readonly<{ event: EventItem; showFinancials: boolean }>) {
  const money = [
    { label: M.totalSales, value: event.totalSales, tone: 'text-on-surface' },
    { label: M.totalPaid, value: event.totalPaid, tone: 'text-on-surface' },
    {
      label: M.pending,
      value: event.pendingBalance,
      tone: event.pendingBalance > 0 ? 'text-primary' : 'text-on-surface-variant',
    },
  ];

  return (
    <div
      className={`grid gap-3 ${
        showFinancials ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'
      }`}
    >
      <div className={CARD}>
        <p className={`flex items-center gap-1.5 ${LABEL}`}>
          <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {M.orders}
        </p>
        <p className={`${VALUE} text-on-surface`}>{event._count.orders}</p>
      </div>

      {showFinancials &&
        money.map(({ label, value, tone }) => (
          <div key={label} className={CARD}>
            <p className={LABEL}>{label}</p>
            <p className={`${VALUE} ${tone}`}>{formatCurrency(value)}</p>
          </div>
        ))}
    </div>
  );
}
