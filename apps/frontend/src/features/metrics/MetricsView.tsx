import { RefreshCw, TrendingUp, type LucideIcon } from 'lucide-react';
import { useState } from 'react';

import { FilterPills } from '../../components/ui/FilterPills';
import { type SegmentedTab, SegmentedTabs, TabPanel } from '../../components/ui/SegmentedTabs';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { useTabParam } from '../../hooks/useTabParam';
import { MetricsPeriodPicker } from './components/MetricsPeriodPicker';
import { MetricsSkeleton } from './components/MetricsSkeleton';
import { SalesTab } from './components/SalesTab';
import {
  DEFAULT_METRICS_TAB,
  METRICS_MESSAGES as M,
  METRICS_TAB_IDS,
  METRICS_TAB_LABELS,
  METRICS_TAB_PARAM,
  type MetricsTab,
  PRESET_OPTIONS,
} from './metrics.constants';
import { useMetricsReports } from './metrics.hooks';
import type { DateRange, MetricsPreset, SalesGroupBy } from './metrics.types';
import { formatBogotaDate, getPresetRange } from './metrics.utils';

const TAB_ICONS: Record<MetricsTab, LucideIcon> = { sales: TrendingUp };

const TABS: SegmentedTab<MetricsTab>[] = METRICS_TAB_IDS.map((id) => ({
  id,
  label: METRICS_TAB_LABELS[id],
  icon: TAB_ICONS[id],
}));

/** Sales, collection, products, combos and events for a day, week, month or custom range. */
export function MetricsView() {
  const [activeTab, selectTab] = useTabParam(
    METRICS_TAB_PARAM,
    METRICS_TAB_IDS,
    DEFAULT_METRICS_TAB,
  );
  const [preset, setPreset] = useState<MetricsPreset>('day');
  const [range, setRange] = useState<DateRange>(() => getPresetRange('day'));
  const [groupBy, setGroupBy] = useState<SalesGroupBy>('day');
  const { sales, isLoading, error, refetch } = useMetricsReports(range, groupBy);
  const today = formatBogotaDate(new Date());

  const changePreset = (next: MetricsPreset) => {
    setPreset(next);
    if (next !== 'custom') {
      setRange(getPresetRange(next));
      setGroupBy('day');
    }
  };

  const showInitialSkeleton = isLoading && !sales;

  return (
    <div className="flex min-h-full w-full flex-col bg-surface">
      <div className="mx-auto w-full max-w-6xl px-4 pb-2 pt-4 sm:pb-4 sm:pt-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
          {M.title}
        </h1>
        <p className="mt-1 hidden text-sm text-on-surface-variant sm:block">{M.subtitle}</p>
      </div>

      <SegmentedTabs
        idPrefix="metrics"
        tabs={TABS}
        activeTab={activeTab}
        onSelect={selectTab}
        ariaLabel={M.tabsLabel}
        widthClass="max-w-6xl"
      />

      <TabPanel
        idPrefix="metrics"
        tab={activeTab}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-4 pb-24 sm:py-5"
      >
        <div className="flex flex-col gap-3 rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-3.5 shadow-sm sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <FilterPills
              options={PRESET_OPTIONS}
              value={preset}
              onChange={changePreset}
              ariaLabel={M.period.label}
            />
            <button
              type="button"
              onClick={refetch}
              disabled={isLoading}
              aria-label={M.period.refresh}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-surface-variant/40 bg-surface text-on-surface transition-colors hover:border-primary/50 active:scale-95 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="w-full">
            <MetricsPeriodPicker
              preset={preset}
              range={range}
              today={today}
              onRangeChange={setRange}
            />
          </div>
        </div>

        {showInitialSkeleton && <MetricsSkeleton />}
        {!showInitialSkeleton && error && <ErrorState message={error} onRetry={refetch} />}
        {!showInitialSkeleton && !error && activeTab === 'sales' && sales && (
          <SalesTab data={sales} groupBy={groupBy} onGroupByChange={setGroupBy} />
        )}
      </TabPanel>
    </div>
  );
}
