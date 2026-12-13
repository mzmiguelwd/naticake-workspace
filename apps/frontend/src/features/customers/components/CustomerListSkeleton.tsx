import { CUSTOMERS_MESSAGES } from '../customers.constants';

interface CustomerListSkeletonProps {
  rows?: number;
}

export function CustomerListSkeleton({ rows = 6 }: Readonly<CustomerListSkeletonProps>) {
  return (
    <output
      aria-label={CUSTOMERS_MESSAGES.loadingList}
      data-testid="customer-list-skeleton"
      className="flex flex-col gap-3 w-full animate-pulse"
    >
      {Array.from({ length: rows }, (_, idx) => (
        <div
          key={idx}
          className="flex items-center gap-3 p-3.5 bg-surface-container-lowest rounded-2xl border border-surface-variant/20 shadow-sm"
        >
          {/* Avatar placeholder */}
          <div className="w-12 h-12 rounded-xl bg-surface-variant/30 shrink-0" />

          {/* Details placeholder */}
          <div className="flex-1 space-y-2 min-w-0">
            <div className="h-4 bg-surface-variant/40 rounded-md w-3/5" />
            <div className="h-3 bg-surface-variant/30 rounded-md w-2/5" />
          </div>

          {/* Badge placeholder */}
          <div className="w-16 h-6 rounded-lg bg-surface-variant/20 shrink-0" />
        </div>
      ))}
      <span className="sr-only">{CUSTOMERS_MESSAGES.loadingListHint}</span>
    </output>
  );
}
