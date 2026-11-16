import { READY_ORDERS_MESSAGES, READY_SKELETON_CARDS } from '../orders.constants';

export function ReadyOrdersSkeleton() {
  return (
    <div
      role="status"
      aria-label={READY_ORDERS_MESSAGES.skeletonLabel}
      className="space-y-4 animate-pulse px-4 py-2"
    >
      {Array.from({ length: READY_SKELETON_CARDS }, (_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="h-6 w-24 rounded-md bg-surface-variant/40" />
            <div className="h-6 w-20 rounded-full bg-surface-variant/40" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-48 rounded bg-surface-variant/40" />
            <div className="h-4 w-36 rounded bg-surface-variant/40" />
          </div>
          <div className="border-t border-surface-variant/20 pt-3 space-y-2">
            <div className="h-4 w-full rounded bg-surface-variant/40" />
            <div className="h-4 w-3/4 rounded bg-surface-variant/40" />
          </div>
          <div className="flex justify-end pt-2">
            <div className="h-10 w-28 rounded-xl bg-surface-variant/40" />
          </div>
        </div>
      ))}
    </div>
  );
}
