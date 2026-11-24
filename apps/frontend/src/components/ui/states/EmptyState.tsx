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
      className={`flex flex-col items-center justify-center rounded-2xl border border-surface-variant/30 bg-surface-container-lowest px-6 py-10 text-center ${className}`.trim()}
    >
      {Icon && <Icon className="mb-3 h-8 w-8 text-on-surface-variant/45" aria-hidden="true" />}
      <h2 className="text-sm font-semibold text-on-surface">{title}</h2>
      {description && (
        <p className="mt-1 max-w-md text-xs text-on-surface-variant">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </section>
  );
}
