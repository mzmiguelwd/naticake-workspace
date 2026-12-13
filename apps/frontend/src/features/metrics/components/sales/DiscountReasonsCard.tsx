import { Tag } from 'lucide-react';

import { METRICS_MESSAGES } from '../../metrics.constants';
import type { DiscountReasonSalesRow } from '../../metrics.types';
import { formatCop } from '../../metrics.utils';
import { MetricSection } from './MetricSection';

/** Discounts grouped by reason; shown only when the period has any. */
export function DiscountReasonsCard({ rows }: Readonly<{ rows: DiscountReasonSalesRow[] }>) {
  if (rows.length === 0) return null;

  return (
    <MetricSection title={METRICS_MESSAGES.discounts.title} icon={Tag}>
      <ul className="divide-y divide-surface-variant/15">
        {rows.map((row) => (
          <li
            key={row.reason}
            className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-on-surface">{row.reason}</p>
              <p className="text-xs tabular-nums text-on-surface-variant">
                {METRICS_MESSAGES.orders(row.ordersCount)}
              </p>
            </div>
            <span className="shrink-0 text-sm font-bold tabular-nums text-primary">
              -{formatCop(row.totalDiscount)}
            </span>
          </li>
        ))}
      </ul>
    </MetricSection>
  );
}
