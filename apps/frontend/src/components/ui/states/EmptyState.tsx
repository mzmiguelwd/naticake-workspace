import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}: Readonly<EmptyStateProps>) {
  return (
    <section
      className={`flex flex-col items-center justify-center rounded-2xl border border-surface-variant/25 bg-surface-container-lowest px-6 py-10 text-center ${className}`.trim()}
    >
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-high/70 text-on-surface-variant/70">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
      )}
      <h2 className="text-sm font-bold text-on-surface">{title}</h2>
      {description && (
        <p className="mt-1 max-w-md text-xs leading-relaxed text-on-surface-variant">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </section>
  );
}
