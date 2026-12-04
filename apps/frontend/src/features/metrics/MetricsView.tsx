import { ChevronLeft, ChevronRight, RefreshCw, TrendingUp, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { MetricsSkeleton } from './components/MetricsSkeleton';
import { SalesTab } from './components/SalesTab';
import { useMetricsReports } from './metrics.hooks';
import type { DateRange, MetricsPreset, SalesGroupBy } from './metrics.types';
import {
  formatBogotaDate,
  formatRangeLabel,
  getMonthRange,
  getPresetRange,
  getWeekRange,
  shiftBogotaDate,
  shiftYearMonth,
} from './metrics.utils';

const PRESET_OPTIONS = [
  { value: 'day' as const, label: 'Día' },
  { value: 'week' as const, label: 'Semana' },
  { value: 'month' as const, label: 'Mes' },
  { value: 'custom' as const, label: 'Rango' },
];

type ActiveMetricsTab = 'sales';

const METRICS_TAB_IDS: readonly ActiveMetricsTab[] = ['sales'];
const DEFAULT_METRICS_TAB: ActiveMetricsTab = 'sales';
const METRICS_TAB_PARAM = 'tab';

const TAB_LABELS: Record<ActiveMetricsTab, string> = {
  sales: 'Ventas',
};

const TAB_ICONS: Record<ActiveMetricsTab, LucideIcon> = {
  sales: TrendingUp,
};

const TAB_WIDTH_PERCENT = 100 / METRICS_TAB_IDS.length;

function parseMetricsTab(value: string | null): ActiveMetricsTab {
  return METRICS_TAB_IDS.find((id) => id === value) ?? DEFAULT_METRICS_TAB;
}

export function MetricsView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseMetricsTab(searchParams.get(METRICS_TAB_PARAM));
  const activeIndex = METRICS_TAB_IDS.indexOf(activeTab);

  const [preset, setPreset] = useState<MetricsPreset>('day');
  const [range, setRange] = useState<DateRange>(() => getPresetRange('day'));
  const [groupBy, setGroupBy] = useState<SalesGroupBy>('day');

  const { sales, isLoading, error, refetch } = useMetricsReports(range, groupBy);

  const today = formatBogotaDate(new Date());
  const currentYearMonth = today.slice(0, 7);
  const selectedYearMonth = range.from.slice(0, 7);

  const canGoNextDay = range.from < today;
  const canGoNextWeek = range.to < today;
  const canGoNextMonth = selectedYearMonth < currentYearMonth;

  const selectTab = (tab: ActiveMetricsTab) => {
    if (tab === activeTab) return;

    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (tab === DEFAULT_METRICS_TAB) next.delete(METRICS_TAB_PARAM);
        else next.set(METRICS_TAB_PARAM, tab);
        return next;
      },
      { replace: true },
    );

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  function handlePresetChange(next: MetricsPreset) {
    setPreset(next);
    if (next !== 'custom') {
      setRange(getPresetRange(next));
      setGroupBy('day');
    }
  }

  function handleStepDay(delta: -1 | 1) {
    const nextDay = shiftBogotaDate(range.from, delta);
    if (nextDay > today) return;
    setRange({ from: nextDay, to: nextDay });
  }

  function handleStepWeek(delta: -1 | 1) {
    const nextMonday = shiftBogotaDate(range.from, delta * 7);
    if (nextMonday > today) return;
    setRange(getWeekRange(nextMonday, today));
  }

  function handleStepMonth(delta: -1 | 1) {
    const nextMonth = shiftYearMonth(selectedYearMonth, delta);
    if (nextMonth > currentYearMonth) return;
    setRange(getMonthRange(nextMonth, today));
  }

  function handleCustomDateChange(field: 'from' | 'to', value: string) {
    if (!value) return;
    setRange((prev) => ({ ...prev, [field]: value }));
  }

  const showInitialSkeleton = isLoading && !sales;

  const stepBtnClass =
    'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-surface-variant/40 bg-surface text-on-surface transition-colors hover:border-primary/50 active:scale-95 disabled:opacity-40';
  const pickerInputClass =
    'flex h-11 w-full min-w-0 max-w-full flex-1 appearance-none items-center justify-center rounded-lg border border-surface-variant/40 bg-surface px-3 text-center text-base font-semibold text-on-surface';

  const renderPeriodPicker = () => {
    if (preset === 'day') {
      return (
        <div className="flex w-full items-center gap-2 sm:max-w-sm">
          <button
            type="button"
            onClick={() => handleStepDay(-1)}
            aria-label="Día anterior"
            className={stepBtnClass}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <input
            type="date"
            aria-label="Fecha seleccionada"
            value={range.from}
            max={today}
            onChange={(e) => {
              if (e.target.value) setRange({ from: e.target.value, to: e.target.value });
            }}
            className={pickerInputClass}
          />
          <button
            type="button"
            disabled={!canGoNextDay}
            onClick={() => handleStepDay(1)}
            aria-label="Día siguiente"
            className={stepBtnClass}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      );
    }

    if (preset === 'week') {
      return (
        <div className="flex w-full items-center gap-2 sm:max-w-sm">
          <button
            type="button"
            onClick={() => handleStepWeek(-1)}
            aria-label="Semana anterior"
            className={stepBtnClass}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="flex h-11 min-w-0 flex-1 items-center justify-center truncate rounded-lg border border-surface-variant/40 bg-surface px-3 text-base font-semibold leading-none text-on-surface">
            {formatRangeLabel(range)}
          </span>
          <button
            type="button"
            disabled={!canGoNextWeek}
            onClick={() => handleStepWeek(1)}
            aria-label="Semana siguiente"
            className={stepBtnClass}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      );
    }

    if (preset === 'month') {
      return (
        <div className="flex w-full items-center gap-2 sm:max-w-sm">
          <button
            type="button"
            onClick={() => handleStepMonth(-1)}
            aria-label="Mes anterior"
            className={stepBtnClass}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <input
            type="month"
            aria-label="Mes seleccionado"
            value={selectedYearMonth}
            max={currentYearMonth}
            onChange={(e) => {
              if (e.target.value) setRange(getMonthRange(e.target.value, today));
            }}
            className={pickerInputClass}
          />
          <button
            type="button"
            disabled={!canGoNextMonth}
            onClick={() => handleStepMonth(1)}
            aria-label="Mes siguiente"
            className={stepBtnClass}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      );
    }

    return (
      <div className="grid w-full grid-cols-1 gap-2.5 sm:max-w-lg sm:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-on-surface-variant">
          <span>Desde</span>
          <input
            type="date"
            value={range.from}
            max={range.to}
            onChange={(e) => handleCustomDateChange('from', e.target.value)}
            className="flex h-11 w-full min-w-0 max-w-full appearance-none items-center rounded-lg border border-surface-variant/40 bg-surface px-3 text-base font-semibold text-on-surface"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-on-surface-variant">
          <span>Hasta</span>
          <input
            type="date"
            value={range.to}
            min={range.from}
            max={today}
            onChange={(e) => handleCustomDateChange('to', e.target.value)}
            className="flex h-11 w-full min-w-0 max-w-full appearance-none items-center rounded-lg border border-surface-variant/40 bg-surface px-3 text-base font-semibold text-on-surface"
          />
        </label>
      </div>
    );
  };

  return (
    <div className="flex min-h-full w-full flex-col bg-surface">
      <div className="mx-auto w-full max-w-6xl px-4 pb-2 pt-4 sm:pb-4 sm:pt-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">Métricas</h1>
        <p className="mt-1 hidden text-sm text-on-surface-variant sm:block">
          Resumen de ventas, recaudo, productos, combos y eventos.
        </p>
      </div>

      {/* Sticky segmented tabs (mismo patrón que Caja) */}
      <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-30 border-b border-surface-variant/20 bg-surface/95 py-2.5 shadow-sm backdrop-blur-md">
        <div className="mx-auto w-full max-w-6xl px-4">
          <div
            role="tablist"
            aria-label="Secciones de métricas"
            className="relative flex rounded-xl border border-outline-variant/40 bg-surface-container-high/80 p-1"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 p-1">
              <div
                className="h-full rounded-lg bg-surface-container-lowest shadow-sm ring-1 ring-black/5 transition-transform duration-300 ease-out"
                style={{
                  width: `${TAB_WIDTH_PERCENT}%`,
                  transform: `translateX(${activeIndex * 100}%)`,
                }}
              />
            </div>

            {METRICS_TAB_IDS.map((tab) => {
              const Icon = TAB_ICONS[tab];
              const isActive = tab === activeTab;

              return (
                <button
                  key={tab}
                  id={`metrics-tab-${tab}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`metrics-panel-${tab}`}
                  onClick={() => selectTab(tab)}
                  className={`relative z-10 flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-bold transition-all active:scale-[0.97] ${
                    isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon
                    aria-hidden="true"
                    className={`h-4 w-4 transition-transform ${isActive ? 'scale-110' : ''}`}
                  />
                  <span>{TAB_LABELS[tab]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div
        id={`metrics-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`metrics-tab-${activeTab}`}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-4 pb-24 sm:py-5"
      >
        {/* Period controls */}
        <div className="flex flex-col gap-3 rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-3.5 shadow-sm sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <FilterPills
              options={PRESET_OPTIONS}
              value={preset}
              onChange={handlePresetChange}
              ariaLabel="Seleccionar periodo de métricas"
            />

            <button
              type="button"
              onClick={refetch}
              disabled={isLoading}
              aria-label="Actualizar métricas"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-surface-variant/40 bg-surface text-on-surface transition-colors hover:border-primary/50 active:scale-95 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="w-full">{renderPeriodPicker()}</div>
        </div>

        {showInitialSkeleton && <MetricsSkeleton />}
        {!showInitialSkeleton && error && <ErrorState message={error} onRetry={refetch} />}
        {!showInitialSkeleton && !error && activeTab === 'sales' && sales && (
          <SalesTab data={sales} groupBy={groupBy} onGroupByChange={setGroupBy} />
        )}
      </div>
    </div>
  );
}
