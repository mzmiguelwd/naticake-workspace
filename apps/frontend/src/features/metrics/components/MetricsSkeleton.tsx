import { METRICS_MESSAGES } from '../metrics.constants';

export function MetricsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label={METRICS_MESSAGES.loading}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'].map((key) => (
          <div
            key={key}
            className="h-28 animate-pulse rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4"
          >
            <div className="h-3.5 w-24 rounded bg-surface-variant/30" />
            <div className="mt-4 h-7 w-32 rounded bg-surface-variant/40" />
            <div className="mt-2 h-3 w-20 rounded bg-surface-variant/25" />
          </div>
        ))}
      </div>

      <div className="h-80 animate-pulse rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5">
        <div className="h-4 w-40 rounded bg-surface-variant/30" />
        <div className="mt-6 h-56 w-full rounded-xl bg-surface-variant/20" />
      </div>
    </div>
  );
}
