import { KDS_MESSAGES } from '../kitchen.constants';

export function KitchenSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label={KDS_MESSAGES.loading}
      className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
    >
      {[0, 1, 2].map((col) => (
        <div key={col} className="flex flex-col gap-3">
          <div className="h-6 w-40 animate-pulse rounded-lg bg-surface-variant/30" />
          {[0, 1].map((card) => (
            <div
              key={card}
              className="h-44 animate-pulse rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4"
            />
          ))}
        </div>
      ))}
    </div>
  );
}
