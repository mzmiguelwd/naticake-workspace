import { ChevronLeft, ChevronRight } from 'lucide-react';

import { METRICS_MESSAGES } from '../metrics.constants';
import type { DateRange, MetricsPreset } from '../metrics.types';
import { canStepForward, formatRangeLabel, getMonthRange, stepPeriod } from '../metrics.utils';

const M = METRICS_MESSAGES.period;

const STEP_BUTTON =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-surface-variant/40 bg-surface text-on-surface transition-colors hover:border-primary/50 active:scale-95 disabled:opacity-40';
const PICKER =
  'flex h-11 w-full min-w-0 max-w-full flex-1 appearance-none items-center justify-center rounded-lg border border-surface-variant/40 bg-surface px-3 text-center text-base font-semibold text-on-surface';
const RANGE_INPUT =
  'flex h-11 w-full min-w-0 max-w-full appearance-none items-center rounded-lg border border-surface-variant/40 bg-surface px-3 text-base font-semibold text-on-surface';

const STEP_LABELS = {
  day: { previous: M.previousDay, next: M.nextDay },
  week: { previous: M.previousWeek, next: M.nextWeek },
  month: { previous: M.previousMonth, next: M.nextMonth },
} as const;

interface MetricsPeriodPickerProps {
  preset: MetricsPreset;
  range: DateRange;
  /** Today in Bogotá (YYYY-MM-DD): nothing after it can be picked. */
  today: string;
  onRangeChange: (range: DateRange) => void;
}

/** Arrows and a picker for a day, a week or a month; two dates for a custom range. */
export function MetricsPeriodPicker({
  preset,
  range,
  today,
  onRangeChange,
}: Readonly<MetricsPeriodPickerProps>) {
  if (preset === 'custom') {
    return (
      <div className="grid w-full grid-cols-1 gap-2.5 sm:max-w-lg sm:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-on-surface-variant">
          <span>{M.from}</span>
          <input
            type="date"
            value={range.from}
            max={range.to}
            onChange={(e) => {
              if (e.target.value) onRangeChange({ ...range, from: e.target.value });
            }}
            className={RANGE_INPUT}
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-on-surface-variant">
          <span>{M.to}</span>
          <input
            type="date"
            value={range.to}
            min={range.from}
            max={today}
            onChange={(e) => {
              if (e.target.value) onRangeChange({ ...range, to: e.target.value });
            }}
            className={RANGE_INPUT}
          />
        </label>
      </div>
    );
  }

  const step = (delta: -1 | 1) => {
    const next = stepPeriod(preset, range, delta, today);
    if (next) onRangeChange(next);
  };

  const renderCenter = () => {
    if (preset === 'day') {
      return (
        <input
          type="date"
          aria-label={M.selectedDay}
          value={range.from}
          max={today}
          onChange={(e) => {
            if (e.target.value) onRangeChange({ from: e.target.value, to: e.target.value });
          }}
          className={PICKER}
        />
      );
    }
    if (preset === 'month') {
      return (
        <input
          type="month"
          aria-label={M.selectedMonth}
          value={range.from.slice(0, 7)}
          max={today.slice(0, 7)}
          onChange={(e) => {
            if (e.target.value) onRangeChange(getMonthRange(e.target.value, today));
          }}
          className={PICKER}
        />
      );
    }
    return (
      <span className="flex h-11 min-w-0 flex-1 items-center justify-center truncate rounded-lg border border-surface-variant/40 bg-surface px-3 text-base font-semibold leading-none text-on-surface">
        {formatRangeLabel(range)}
      </span>
    );
  };

  return (
    <div className="flex w-full items-center gap-2 sm:max-w-sm">
      <button
        type="button"
        onClick={() => step(-1)}
        aria-label={STEP_LABELS[preset].previous}
        className={STEP_BUTTON}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      {renderCenter()}
      <button
        type="button"
        disabled={!canStepForward(preset, range, today)}
        onClick={() => step(1)}
        aria-label={STEP_LABELS[preset].next}
        className={STEP_BUTTON}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
