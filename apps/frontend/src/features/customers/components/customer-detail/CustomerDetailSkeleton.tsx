import { CUSTOMERS_MESSAGES } from '../../customers.constants';

export function CustomerDetailSkeleton() {
  return (
    <output
      aria-label={CUSTOMERS_MESSAGES.loadingDetail}
      data-testid="customer-detail-skeleton"
      className="flex flex-col gap-4 w-full animate-pulse"
    >
      {/* Header card skeleton */}
      <div className="bg-surface-container-lowest rounded-2xl p-5 border border-surface-variant/20 shadow-sm flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-surface-variant/30 shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-5 bg-surface-variant/40 rounded-md w-1/2" />
            <div className="h-4 bg-surface-variant/30 rounded-md w-1/3" />
          </div>
        </div>
        <div className="h-6 bg-surface-variant/20 rounded-md w-1/4 mt-1" />
      </div>

      {/* Metrics grid skeleton */}
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }, (_, idx) => (
          <div
            key={idx}
            className="bg-surface-container-lowest rounded-2xl p-3 border border-surface-variant/20 flex flex-col gap-2"
          >
            <div className="h-3 bg-surface-variant/30 rounded w-3/4" />
            <div className="h-5 bg-surface-variant/40 rounded w-1/2" />
          </div>
        ))}
      </div>

      {/* Orders section skeleton */}
      <div className="bg-surface-container-lowest rounded-2xl p-4 border border-surface-variant/20 shadow-sm flex flex-col gap-3">
        <div className="h-4 bg-surface-variant/40 rounded w-1/3 mb-1" />
        {Array.from({ length: 4 }, (_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between py-2.5 border-b border-surface-variant/10 last:border-0"
          >
            <div className="space-y-1.5 flex-1">
              <div className="h-4 bg-surface-variant/30 rounded w-1/4" />
              <div className="h-3 bg-surface-variant/20 rounded w-1/3" />
            </div>
            <div className="h-6 bg-surface-variant/20 rounded-lg w-16" />
          </div>
        ))}
      </div>
      <span className="sr-only">{CUSTOMERS_MESSAGES.loadingDetailHint}</span>
    </output>
  );
}
