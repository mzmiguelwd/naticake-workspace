import { CreditCard } from 'lucide-react';

import { PAYMENT_METHOD_LABELS } from '../../../orders/orders.constants';
import type { PaymentMethod } from '../../../orders/orders.types';
import { METRICS_MESSAGES, MIN_PAYMENT_BAR_PCT } from '../../metrics.constants';
import type { PaymentMethodSalesMetric } from '../../metrics.types';
import { formatCop, percentOf } from '../../metrics.utils';
import { MetricBar, MetricSection } from './MetricSection';

const M = METRICS_MESSAGES.payments;

interface PaymentMethodsCardProps {
  methods: PaymentMethodSalesMetric[];
  totalPaid: number;
}

/** Collected money by payment method, with its share of the total. */
export function PaymentMethodsCard({ methods, totalPaid }: Readonly<PaymentMethodsCardProps>) {
  return (
    <MetricSection title={M.title} icon={CreditCard} isEmpty={methods.length === 0} empty={M.empty}>
      <ul className="flex flex-col gap-3">
        {methods.map((item) => {
          const amount = Number(item.totalAmount) || 0;
          const pct = percentOf(amount, totalPaid);
          return (
            <li key={item.method} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-bold text-on-surface">
                  {PAYMENT_METHOD_LABELS[item.method as PaymentMethod] ?? item.method}
                </span>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-on-surface-variant">
                  {METRICS_MESSAGES.paymentsCount(item.paymentsCount)} ·{' '}
                  <strong className="text-on-surface">{formatCop(amount)}</strong> ({pct}%)
                </span>
              </div>
              <MetricBar pct={Math.max(MIN_PAYMENT_BAR_PCT, pct)} tone="tertiary" />
            </li>
          );
        })}
      </ul>
    </MetricSection>
  );
}
