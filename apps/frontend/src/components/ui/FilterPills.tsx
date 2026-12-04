export interface FilterPillOption<T extends string> {
  value: T;
  label: string;
}

interface FilterPillsProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: readonly FilterPillOption<T>[];
  ariaLabel: string;
  className?: string;
}

/** Segmented pill tabs for switching between mutually exclusive filter states. */
export function FilterPills<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
}: Readonly<FilterPillsProps<T>>) {
  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${className}`.trim()}
      role="tablist"
      aria-label={ariaLabel}
    >
      {options.map((option) => {
        const isSelected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(option.value)}
            className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors active:scale-95 ${
              isSelected
                ? 'border-primary bg-primary text-on-primary shadow-sm'
                : 'border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:border-primary/40 hover:text-on-surface'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
