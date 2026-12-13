import { CheckCircle2, Clock, DollarSign, PackageCheck, type LucideIcon } from 'lucide-react';

import { formatCurrency } from '../../../../utils/currency';
import { CUSTOMERS_MESSAGES } from '../../customers.constants';
import type { CustomerDetail } from '../../customers.types';

const M = CUSTOMERS_MESSAGES.metrics;

interface MetricProps {
  icon: LucideIcon;
  label: string;
  value: string;
  valueClassName?: string;
}

function Metric({ icon: Icon, label, value, valueClassName }: Readonly<MetricProps>) {
  return (
    <div className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 shadow-sm">
      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </p>
      <p
        className={`mt-1 truncate text-xl font-black tabular-nums ${valueClassName ?? 'text-on-surface'}`}
      >
        {value}
      </p>
    </div>
  );
}

/** Paid and pending money (for users who see money), paid and delivered orders. */
export function CustomerMetrics({ customer }: Readonly<{ customer: CustomerDetail }>) {
  const hasFinancials = customer.totalSpent !== undefined;
  const pendingBalance = customer.pendingBalance ?? 0;

  return (
    <div className={`grid gap-3 ${hasFinancials ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'}`}>
      {hasFinancials && (
        <>
          <Metric
            icon={DollarSign}
            label={M.totalPaid}
            value={formatCurrency(customer.totalSpent ?? 0)}
          />
          <Metric
            icon={Clock}
            label={M.toCollect}
            value={formatCurrency(pendingBalance)}
            valueClassName={pendingBalance > 0 ? 'text-primary' : 'text-on-surface-variant'}
          />
        </>
      )}
      <Metric icon={CheckCircle2} label={M.paid} value={String(customer.totalOrders)} />
      <Metric icon={PackageCheck} label={M.delivered} value={String(customer.deliveredOrders)} />
    </div>
  );
}
