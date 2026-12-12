import { ClipboardList, History, type LucideIcon, Receipt, Store } from 'lucide-react';

import { type SegmentedTab, SegmentedTabs, TabPanel } from '../../components/ui/SegmentedTabs';
import { useTabParam } from '../../hooks/useTabParam';
import { useCan } from '../auth/auth.store';
import { ProofsTab } from '../transfer-payments/components/ProofsTab';
import { PROOF_REVIEW_PERMISSION } from '../transfer-payments/transfer-payments.constants';
import { usePendingProofs } from '../transfer-payments/usePendingProofs';
import { BulkEntryTab } from './components/bulk-entry/BulkEntryTab';
import { useBulkEntryStore } from './components/bulk-entry/bulk-entry.store';
import { LiveCheckoutTab } from './components/checkout/LiveCheckoutTab';
import { TodayOrdersTab } from './components/today-orders/TodayOrdersTab';
import {
  DEFAULT_POS_TAB,
  POS_TAB_IDS,
  POS_TAB_LABELS,
  POS_REVIEW_TABS,
  POS_TAB_PARAM,
  POS_TAB_SHORT_LABELS,
  POS_VIEW_MESSAGES as M,
  type PosTab,
} from './pos.constants';

const TAB_ICONS: Record<PosTab, LucideIcon> = {
  live: Store,
  manual: History,
  orders: ClipboardList,
  proofs: Receipt,
};

const countBadge = (count: number) => (
  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold tabular-nums text-on-primary">
    {count}
  </span>
);

/**
 * Caja: counter sales, bulk records, today's orders and, for staff who confirm payments, the
 * transfer proofs to verify; one tab each (kept in `?tab=`).
 */
export function PosView() {
  const canReviewProofs = useCan(PROOF_REVIEW_PERMISSION);
  const tabIds = canReviewProofs
    ? POS_TAB_IDS
    : POS_TAB_IDS.filter((id) => !POS_REVIEW_TABS.includes(id));
  const [activeTab, selectTab] = useTabParam(POS_TAB_PARAM, tabIds, DEFAULT_POS_TAB);
  // Polled from here so the tab badge stays current while another tab is open.
  const proofs = usePendingProofs(canReviewProofs);
  const pendingProofs = proofs.data?.length ?? 0;
  const bulkDraftUnits = useBulkEntryStore((state) =>
    Object.values(state.quantities).reduce((sum, qty) => sum + qty, 0),
  );

  const tabs: SegmentedTab<PosTab>[] = tabIds.map((id) => ({
    id,
    label: POS_TAB_LABELS[id],
    shortLabel: POS_TAB_SHORT_LABELS[id] ?? POS_TAB_LABELS[id].split(' ')[0],
    icon: TAB_ICONS[id],
    badge:
      id === 'manual' && bulkDraftUnits > 0
        ? countBadge(bulkDraftUnits)
        : id === 'proofs' && pendingProofs > 0
          ? countBadge(pendingProofs)
          : undefined,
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
        {activeTab === 'proofs' && (
          <ProofsTab
            proofs={proofs.data}
            error={proofs.error}
            isLoading={proofs.isLoading}
            refresh={proofs.refresh}
          />
        )}
      </TabPanel>
    </div>
  );
}
