import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

interface OrderFormSectionProps {
  title: string;
  summary: string;
  icon: ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  hasError?: boolean;
  isHighlighted?: boolean;
  children: ReactNode;
}

export function OrderFormSection({
  title,
  summary,
  icon,
  isOpen,
  onToggle,
  hasError = false,
  isHighlighted = false,
  children,
}: Readonly<OrderFormSectionProps>) {
  let borderClass = 'border-surface-variant/30 bg-surface-container-lowest';
  if (hasError) {
    borderClass = 'border-error/60 bg-error/5';
  } else if (isHighlighted) {
    borderClass = 'border-primary/40 bg-primary/5';
  }

  return (
    <div className={`overflow-hidden rounded-xl border transition-colors ${borderClass}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-variant/10"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={hasError ? 'text-error' : 'text-primary'} aria-hidden="true">
            {icon}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-on-surface">{title}</p>
            <p className="truncate text-xs text-on-surface-variant">{summary}</p>
          </div>
        </div>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-on-surface-variant transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="border-t border-surface-variant/20 bg-surface-container-lowest px-3.5 py-3.5">
          {children}
        </div>
      )}
    </div>
  );
}
