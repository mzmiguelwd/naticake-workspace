import { ClipboardList, History, type LucideIcon, Store } from 'lucide-react';

import { type SegmentedTab, SegmentedTabs, TabPanel } from '../../components/ui/SegmentedTabs';
import { useTabParam } from '../../hooks/useTabParam';
import { BulkEntryTab } from './components/bulk-entry/BulkEntryTab';
import { useBulkEntryStore } from './components/bulk-entry/bulk-entry.store';
import { LiveCheckoutTab } from './components/checkout/LiveCheckoutTab';
import { TodayOrdersTab } from './components/today-orders/TodayOrdersTab';
import {
  DEFAULT_POS_TAB,
  POS_TAB_IDS,
  POS_TAB_LABELS,
  POS_TAB_PARAM,
  POS_VIEW_MESSAGES as M,
  type PosTab,
} from './pos.constants';

const TAB_ICONS: Record<PosTab, LucideIcon> = {
  live: Store,
  manual: History,
  orders: ClipboardList,
};

/** Caja: counter sales, bulk records and today's orders, one tab each (kept in `?tab=`). */
export function PosView() {
  const [activeTab, selectTab] = useTabParam(POS_TAB_PARAM, POS_TAB_IDS, DEFAULT_POS_TAB);
  const bulkDraftUnits = useBulkEntryStore((state) =>
    Object.values(state.quantities).reduce((sum, qty) => sum + qty, 0),
  );

  const tabs: SegmentedTab<PosTab>[] = POS_TAB_IDS.map((id) => ({
    id,
    label: POS_TAB_LABELS[id],
    shortLabel: POS_TAB_LABELS[id].split(' ')[0],
    icon: TAB_ICONS[id],
    badge:
      id === 'manual' && bulkDraftUnits > 0 ? (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold tabular-nums text-on-primary">
          {bulkDraftUnits}
        </span>
      ) : undefined,
  }));

  return (
    <div className="flex min-h-full w-full flex-col bg-surface">
      <div className="mx-auto w-full max-w-4xl px-4 pb-2 pt-4 sm:pb-4 sm:pt-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
          {M.title}
        </h1>
        <p className="mt-1 hidden text-sm text-on-surface-variant sm:block">{M.subtitle}</p>
      </div>

      <SegmentedTabs
        idPrefix="pos"
        tabs={tabs}
        activeTab={activeTab}
        onSelect={selectTab}
        ariaLabel={M.tabsLabel}
        widthClass="max-w-4xl"
      />

      <TabPanel idPrefix="pos" tab={activeTab} className="mx-auto mt-2 w-full max-w-4xl flex-1">
        {activeTab === 'live' && <LiveCheckoutTab />}
        {activeTab === 'manual' && <BulkEntryTab />}
        {activeTab === 'orders' && <TodayOrdersTab />}
      </TabPanel>
    </div>
  );
}
