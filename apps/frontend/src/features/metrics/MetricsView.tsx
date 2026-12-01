import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

import { FilterPills } from '../../components/ui/FilterPills';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { MetricsSkeleton } from './components/MetricsSkeleton';
import { PrepTimesTab } from './components/PrepTimesTab';
import { RetentionTab } from './components/RetentionTab';
import { SalesTab } from './components/SalesTab';
import { useMetricsReports } from './metrics.hooks';
import type { DateRange, MetricsPreset, MetricsTab, SalesGroupBy } from './metrics.types';
import { formatBogotaDate, getPresetRange, shiftBogotaDate } from './metrics.utils';

const PRESET_OPTIONS = [
  { value: 'today' as const, label: 'Hoy' },
  { value: 'yesterday' as const, label: 'Ayer' },
  { value: '7d' as const, label: '7 días' },
  { value: '30d' as const, label: '30 días' },
  { value: 'month' as const, label: 'Este mes' },
  { value: 'custom' as const, label: 'Rango' },
];

const TAB_OPTIONS = [
  { value: 'sales' as const, label: 'Ventas' },
  { value: 'retention' as const, label: 'Retención' },
  { value: 'prep' as const, label: 'Cocina' },
];

export function MetricsView() {
  const [preset, setPreset] = useState<MetricsPreset>('today');
  const [range, setRange] = useState<DateRange>(() => getPresetRange('today'));
  const [groupBy, setGroupBy] = useState<SalesGroupBy>('day');
  const [activeTab, setActiveTab] = useState<MetricsTab>('sales');

  const { sales, retention, prepTimes, isLoading, error, refetch } = useMetricsReports(
    range,
    groupBy,
  );

  const today = formatBogotaDate(new Date());
  const isSingleDay = range.from === range.to;
  const canGoNextDay = isSingleDay && range.to < today;

  function handlePresetChange(next: MetricsPreset) {
    setPreset(next);
    if (next !== 'custom') {
      setRange(getPresetRange(next));
    }
  }

  function handleDateChange(field: 'from' | 'to', value: string) {
    if (!value) return;
    setPreset('custom');
    setRange((prev) => ({ ...prev, [field]: value }));
  }

  function handleSingleDayChange(value: string) {
    if (!value) return;
    const yesterday = shiftBogotaDate(today, -1);
    if (value === today) setPreset('today');
    else if (value === yesterday) setPreset('yesterday');
    else setPreset('custom');
    setRange({ from: value, to: value });
  }

  function handleStepDay(delta: -1 | 1) {
    const nextDay = shiftBogotaDate(range.from, delta);
    if (nextDay > today) return;
    handleSingleDayChange(nextDay);
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6">
      <PageHeader
        title="Métricas"
        description="Resumen de ventas, retención de clientes y tiempos de cocina."
      />

      {/* Date range controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterPills
            options={PRESET_OPTIONS}
            value={preset}
            onChange={handlePresetChange}
            ariaLabel="Seleccionar periodo de métricas"
          />

          {isSingleDay && preset !== 'custom' ? (
            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => handleStepDay(-1)}
                aria-label="Día anterior"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-variant/40 bg-surface text-on-surface transition-colors hover:border-primary/50 active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <input
                type="date"
                aria-label="Fecha seleccionada"
                value={range.from}
                max={today}
                onChange={(e) => handleSingleDayChange(e.target.value)}
                className="rounded-lg border border-surface-variant/40 bg-surface px-2.5 py-1.5 text-base font-semibold text-on-surface"
              />

              <button
                type="button"
                disabled={!canGoNextDay}
                onClick={() => handleStepDay(1)}
                aria-label="Día siguiente"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-variant/40 bg-surface text-on-surface transition-colors hover:border-primary/50 active:scale-95 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5 font-semibold text-on-surface-variant">
                <span>Desde</span>
                <input
                  type="date"
                  value={range.from}
                  max={range.to}
                  onChange={(e) => handleDateChange('from', e.target.value)}
                  className="rounded-lg border border-surface-variant/40 bg-surface px-2.5 py-1.5 text-base font-semibold text-on-surface"
                />
              </label>
              <label className="flex items-center gap-1.5 font-semibold text-on-surface-variant">
                <span>Hasta</span>
                <input
                  type="date"
                  value={range.to}
                  min={range.from}
                  max={today}
                  onChange={(e) => handleDateChange('to', e.target.value)}
                  className="rounded-lg border border-surface-variant/40 bg-surface px-2.5 py-1.5 text-base font-semibold text-on-surface"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Section selector */}
      <FilterPills
        options={TAB_OPTIONS}
        value={activeTab}
        onChange={setActiveTab}
        ariaLabel="Secciones de métricas"
      />

      {isLoading && <MetricsSkeleton />}
      {!isLoading && error && <ErrorState message={error} onRetry={refetch} />}
      {!isLoading && !error && activeTab === 'sales' && sales && (
        <SalesTab data={sales} groupBy={groupBy} onGroupByChange={setGroupBy} />
      )}
      {!isLoading && !error && activeTab === 'retention' && retention && (
        <RetentionTab data={retention} />
      )}
      {!isLoading && !error && activeTab === 'prep' && prepTimes && (
        <PrepTimesTab data={prepTimes} />
      )}
    </div>
  );
}
