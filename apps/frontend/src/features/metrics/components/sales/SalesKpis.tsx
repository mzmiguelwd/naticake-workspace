import { Banknote, ClockAlert, DollarSign, ShoppingBag } from 'lucide-react';

import { METRICS_MESSAGES } from '../../metrics.constants';
import type { SalesSummary } from '../../metrics.types';
import { formatCop, percentOf } from '../../metrics.utils';
import { MetricKpiCard } from '../MetricKpiCard';

const M = METRICS_MESSAGES.kpis;

/** Sold, collected, pending and orders for the period. */
export function SalesKpis({ summary }: Readonly<{ summary: SalesSummary }>) {
  const revenue = Number(summary.totalRevenue) || 0;
  const paid = Number(summary.totalPaid) || 0;
  const pending = Number(summary.pendingBalance) || 0;
  const deliveryFees = Number(summary.deliveryFees) || 0;
  const discount = Number(summary.totalDiscount) || 0;
  const net = formatCop(summary.netSales);

  const ordersSubtitle = [
    M.avgTicket(formatCop(summary.avgTicket)),
    ...(summary.cancelledCount > 0 ? [M.cancelled(summary.cancelledCount)] : []),
  ].join(' · ');

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricKpiCard
        label={M.sold}
        value={formatCop(summary.totalRevenue)}
        subtitle={deliveryFees > 0 ? M.netWithDelivery(net, formatCop(deliveryFees)) : M.net(net)}
        icon={DollarSign}
      />
      <MetricKpiCard
        label={M.collected}
        value={formatCop(summary.totalPaid)}
        subtitle={M.collectedPct(Math.min(100, percentOf(paid, revenue)))}
        icon={Banknote}
        tone="tertiary"
      />
      <MetricKpiCard
        label={M.pending}
        value={formatCop(summary.pendingBalance)}
        subtitle={discount > 0 ? M.discounts(formatCop(discount)) : M.pendingHint}
        icon={ClockAlert}
        tone={pending > 0 ? 'primary' : 'default'}
      />
      <MetricKpiCard
        label={M.orders}
        value={summary.ordersCount}
        subtitle={ordersSubtitle}
        icon={ShoppingBag}
      />
    </div>
  );
}
