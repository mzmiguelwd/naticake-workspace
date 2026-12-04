import type { LucideIcon } from 'lucide-react';

interface MetricKpiCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'default' | 'primary' | 'tertiary';
}

const VALUE_TONE_CLASS: Record<NonNullable<MetricKpiCardProps['tone']>, string> = {
  default: 'text-on-surface',
  primary: 'text-primary',
  tertiary: 'text-tertiary',
};

const ICON_TONE_CLASS: Record<NonNullable<MetricKpiCardProps['tone']>, string> = {
  default: 'text-primary',
  primary: 'text-primary',
  tertiary: 'text-tertiary',
};

export function MetricKpiCard({
  label,
  value,
  subtitle,
  icon: Icon,
  tone = 'default',
}: Readonly<MetricKpiCardProps>) {
  return (
    <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wide text-on-surface-variant">
        <span className="truncate">{label}</span>
        <Icon className={`h-4 w-4 shrink-0 ${ICON_TONE_CLASS[tone]}`} aria-hidden="true" />
      </div>
      <p className={`mt-2 text-2xl font-black tabular-nums ${VALUE_TONE_CLASS[tone]}`}>{value}</p>
      {subtitle && <p className="mt-1 text-xs tabular-nums text-on-surface-variant">{subtitle}</p>}
    </div>
  );
}
