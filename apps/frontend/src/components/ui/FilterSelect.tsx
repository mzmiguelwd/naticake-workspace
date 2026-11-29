import { ChevronDown, type LucideIcon } from 'lucide-react';

export interface FilterSelectOption {
  value: string;
  label: string;
}

interface FilterSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly FilterSelectOption[];
  placeholder: string;
  ariaLabel: string;
  icon?: LucideIcon;
  className?: string;
}

/** Styled native select with optional leading icon and custom chevron. */
export function FilterSelect({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
  icon: Icon,
  className = '',
}: Readonly<FilterSelectProps>) {
  return (
    <div className={`relative ${className}`.trim()}>
      {Icon && (
        <Icon
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant/70"
          aria-hidden="true"
        />
      )}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={ariaLabel}
        className={`w-full cursor-pointer appearance-none rounded-2xl border border-surface-variant/30 bg-surface-container-lowest py-2.5 pr-10 text-base lg:text-sm text-on-surface shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary ${
          Icon ? 'pl-9' : 'pl-3.5'
        }`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant/70"
        aria-hidden="true"
      />
    </div>
  );
}
