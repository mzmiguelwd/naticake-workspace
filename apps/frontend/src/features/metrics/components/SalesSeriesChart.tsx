import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { DateRange, SalesGroupBy, SalesSeriesPoint } from '../metrics.types';
import { fillSeriesGaps, formatCop, formatShortBucket } from '../metrics.utils';
import { METRICS_MESSAGES } from '../metrics.constants';

interface SalesSeriesChartProps {
  series: SalesSeriesPoint[];
  groupBy: SalesGroupBy;
  /** The period shown: buckets without sales are drawn at zero. */
  range: DateRange;
}

interface ChartPoint {
  bucket: string;
  label: string;
  netSales: number;
  deliveryFees: number;
  ordersCount: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
}

function SalesTooltip({ active, payload }: Readonly<CustomTooltipProps>) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  return (
    <div className="rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3 py-2 shadow-md">
      <p className="text-xs font-bold text-on-surface">{point.label}</p>
      <p className="mt-1 text-sm font-bold tabular-nums text-primary">
        {formatCop(point.netSales)}
      </p>
      {point.deliveryFees > 0 && (
        <p className="text-xs tabular-nums text-on-surface-variant">
          {METRICS_MESSAGES.series.deliveryFees(formatCop(point.deliveryFees))}
        </p>
      )}
      <p className="text-xs text-on-surface-variant">
        {METRICS_MESSAGES.orders(point.ordersCount)}
      </p>
    </div>
  );
}

function formatCompactCop(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${Math.round(value / 1_000)}k`;
  return `$${value}`;
}

export function SalesSeriesChart({ series, groupBy, range }: Readonly<SalesSeriesChartProps>) {
  if (series.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-surface-variant/40 p-8 text-center text-sm text-on-surface-variant">
        {METRICS_MESSAGES.series.empty}
      </p>
    );
  }

  const data: ChartPoint[] = fillSeriesGaps(series, range, groupBy).map((item) => ({
    bucket: item.bucket,
    label: formatShortBucket(item.bucket, groupBy),
    netSales: Number(item.netSales) || 0,
    deliveryFees: Number(item.deliveryFees) || 0,
    ordersCount: item.ordersCount,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="salesRevenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.28} />
              <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-surface-variant)"
            opacity={0.35}
          />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: 'var(--color-on-surface-variant)' }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tickFormatter={formatCompactCop}
            tick={{ fontSize: 12, fill: 'var(--color-on-surface-variant)' }}
            tickLine={false}
            axisLine={false}
            width={56}
          />
          <Tooltip content={<SalesTooltip />} />
          <Area
            type="monotone"
            dataKey="netSales"
            stroke="var(--color-primary)"
            strokeWidth={2.5}
            fill="url(#salesRevenueFill)"
            activeDot={{ r: 5, strokeWidth: 0, fill: 'var(--color-primary)' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
