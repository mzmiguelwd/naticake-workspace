import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <section className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-surface-variant/60 px-6 py-12 text-center">
      <h2 className="text-lg font-semibold text-on-surface">{title}</h2>

      {description && (
        <p className="max-w-md text-sm text-on-surface-variant">
          {description}
        </p>
      )}

      {action && <div className="mt-2">{action}</div>}
    </section>
  );
}
