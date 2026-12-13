import { ORDER_DETAIL_MESSAGES } from '../../orders.constants';

/** Same blocks as the order detail (badges, customer, products, payments), so nothing jumps. */
export function OrderDetailSkeleton() {
  return (
    <output
      aria-label={ORDER_DETAIL_MESSAGES.loading}
      className="flex w-full flex-col gap-5 animate-pulse"
    >
      <div className="flex gap-2">
        <div className="h-6 w-24 rounded-full bg-surface-variant/40" />
        <div className="h-6 w-20 rounded-full bg-surface-variant/30" />
      </div>
      <div className="h-12 rounded-xl bg-surface-variant/20" />
      <div className="space-y-3 rounded-xl border border-surface-variant/20 p-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-surface-variant/30" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/4 rounded bg-surface-variant/30" />
            <div className="h-4 w-1/2 rounded bg-surface-variant/40" />
          </div>
        </div>
        <div className="h-3 w-2/3 rounded bg-surface-variant/20" />
      </div>
      <div className="space-y-3 rounded-xl border border-surface-variant/20 p-4">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex justify-between">
            <div className="h-4 w-1/2 rounded bg-surface-variant/30" />
            <div className="h-4 w-16 rounded bg-surface-variant/30" />
          </div>
        ))}
      </div>
      <div className="h-24 rounded-xl bg-surface-variant/20" />
    </output>
  );
}
