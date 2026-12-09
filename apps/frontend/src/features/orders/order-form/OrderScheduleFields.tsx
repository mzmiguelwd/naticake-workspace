import { Calendar, Clock, History, Zap } from 'lucide-react';

import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { formatLocalDateTimeInput } from '../../../utils/date';
import { ORDER_FORM_MESSAGES } from './order-form.constants';

export type ScheduleMode = 'now' | 'future' | 'past';

interface OrderScheduleFieldsProps {
  mode: ScheduleMode;
  onModeChange: (mode: ScheduleMode) => void;
  scheduledFor: string;
  onScheduledForChange: (val: string) => void;
  maxPrepTime: number;
  errors: Record<string, string>;
  /** False when editing: only the date and time can change (no now/scheduled/past choice). */
  showModeSelector?: boolean;
}

const OPTIONS: readonly { value: ScheduleMode; label: string; icon: typeof Zap }[] = [
  { value: 'now', label: ORDER_FORM_MESSAGES.schedule.now, icon: Zap },
  { value: 'future', label: ORDER_FORM_MESSAGES.schedule.future, icon: Clock },
  { value: 'past', label: ORDER_FORM_MESSAGES.schedule.past, icon: History },
];

export function OrderScheduleFields({
  mode,
  onModeChange,
  scheduledFor,
  onScheduledForChange,
  maxPrepTime,
  errors,
  showModeSelector = true,
}: Readonly<OrderScheduleFieldsProps>) {
  const isPast = mode === 'past';
  const isFuture = mode === 'future';

  return (
    <div className="space-y-3">
      {/* Control segmentado (mismo patrón que Caja y Descuentos) */}
      {showModeSelector && (
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-outline-variant/40 bg-surface-container-high/80 p-1">
          {OPTIONS.map(({ value, label, icon: Icon }) => {
            const isActive = mode === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onModeChange(value)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all active:scale-[0.98] sm:text-sm ${
                  isActive
                    ? 'bg-surface-container-lowest text-primary shadow-sm ring-1 ring-black/5'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      )}

      {mode !== 'now' && (
        <div
          className={`space-y-2 ${showModeSelector ? 'border-t border-surface-variant/20 pt-3' : ''} animate-in fade-in slide-in-from-top-1`}
        >
          <FormField
            id="scheduled-for"
            label={
              isPast
                ? ORDER_FORM_MESSAGES.schedule.saleDateTime
                : ORDER_FORM_MESSAGES.schedule.deliveryDateTime
            }
            error={errors.scheduledFor}
          >
            {(aria) => (
              <div className="relative">
                <Calendar
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
                  aria-hidden="true"
                />
                <input
                  id="scheduled-for"
                  type="datetime-local"
                  {...aria}
                  required
                  max={isPast ? formatLocalDateTimeInput(new Date()) : undefined}
                  value={scheduledFor}
                  onChange={(e) => onScheduledForChange(e.target.value)}
                  className={`${FORM_CONTROL_CLASS} flex h-11 w-full min-w-0 max-w-full appearance-none items-center pl-9 text-base font-semibold tabular-nums`}
                />
              </div>
            )}
          </FormField>

          {isFuture && maxPrepTime > 0 && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{ORDER_FORM_MESSAGES.schedule.prepEstimate(maxPrepTime)}</span>
            </p>
          )}

          {isPast && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
              <History className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>{ORDER_FORM_MESSAGES.schedule.pastNote}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
