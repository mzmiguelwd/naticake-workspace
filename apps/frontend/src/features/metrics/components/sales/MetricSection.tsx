import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface MetricSectionProps {
  title: string;
  icon?: LucideIcon;
  /** Small line under the title. */
  subtitle?: string;
  /** Controls on the right of the title (sort, group). */
  actions?: ReactNode;
  /** Shown instead of the content when there is nothing to show. */
  empty?: string;
  isEmpty?: boolean;
  children?: ReactNode;
}

/** The card every metric section uses: title, optional controls, content or an empty line. */
export function MetricSection({
  title,
  icon: Icon,
  subtitle,
  actions,
  empty,
  isEmpty = false,
  children,
}: Readonly<MetricSectionProps>) {
  return (
    <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-on-surface">
            {Icon && <Icon className="h-4 w-4 text-primary" aria-hidden="true" />}
            {title}
          </h2>
          {subtitle && <p className="text-xs text-on-surface-variant">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {isEmpty ? <p className="text-sm text-on-surface-variant">{empty}</p> : children}
    </section>
  );
}

/** Horizontal share bar under a row. */
export function MetricBar({ pct, tone }: Readonly<{ pct: number; tone: 'primary' | 'tertiary' }>) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-variant/25">
      <div
        className={`h-full rounded-full transition-all ${tone === 'primary' ? 'bg-primary' : 'bg-tertiary'}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
