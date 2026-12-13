import { Calendar, History, Zap } from 'lucide-react';

import { FORM_CONTROL_CLASS, FormField } from '../../../../components/ui/FormField';
import { formatLocalDateTimeInput } from '../../../../utils/date';
import { BULK_ENTRY_MESSAGES as M } from './bulk-entry.constants';

interface BulkDateSectionProps {
  isPastDate: boolean;
  recordedAt: string;
  disabled: boolean;
  onToggle: (past: boolean) => void;
  onChange: (value: string) => void;
}

const MODES = [
  { past: false, label: M.currentShift, icon: Zap },
  { past: true, label: M.pastDate, icon: History },
] as const;

/** When the sales happened: this shift, or a past date that counts in that day's metrics. */
export function BulkDateSection({
  isPastDate,
  recordedAt,
  disabled,
  onToggle,
  onChange,
}: Readonly<BulkDateSectionProps>) {
  return (
    <div className="space-y-3 px-4">
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-outline-variant/40 bg-surface-container-high/80 p-1">
        {MODES.map(({ past, label, icon: Icon }) => (
          <button
            key={label}
            type="button"
            disabled={disabled}
            aria-pressed={isPastDate === past}
            onClick={() => onToggle(past)}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all active:scale-[0.98] sm:text-sm ${
              isPastDate === past
                ? 'bg-surface-container-lowest text-primary shadow-sm ring-1 ring-black/5'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {isPastDate && (
        <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1">
          <FormField id="bulk-recorded-at" label={M.saleDateTime}>
            {(aria) => (
              <div className="relative">
                <Calendar
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
                  aria-hidden="true"
                />
                <input
                  id="bulk-recorded-at"
                  type="datetime-local"
                  {...aria}
                  required
                  disabled={disabled}
                  max={formatLocalDateTimeInput(new Date())}
                  value={recordedAt}
                  onChange={(e) => onChange(e.target.value)}
                  className={`${FORM_CONTROL_CLASS} flex h-11 w-full min-w-0 max-w-full appearance-none items-center pl-9 text-base font-semibold tabular-nums`}
                />
              </div>
            )}
          </FormField>
          <p className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
            <History className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{M.pastDateNote}</span>
          </p>
        </div>
      )}
    </div>
  );
}
