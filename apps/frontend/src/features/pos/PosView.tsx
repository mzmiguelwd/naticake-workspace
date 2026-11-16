import { History, PackageCheck, Store, type LucideIcon } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

import { ReadyOrdersTab } from '../orders/components/ReadyOrdersTab';
import { CancelOrderPanel } from './components/CancelOrderPanel';
import { LiveCheckoutTab } from './components/LiveCheckoutTab';
import { ManualEntryTab } from './components/ManualEntryTab';
import {
  DEFAULT_POS_TAB,
  POS_TAB_IDS,
  POS_TAB_LABELS,
  POS_TAB_PARAM,
  type PosTab,
} from './pos.constants';

const TAB_ICONS: Record<PosTab, LucideIcon> = {
  live: Store,
  manual: History,
  ready: PackageCheck,
};

const TAB_WIDTH_PERCENT = 100 / POS_TAB_IDS.length;

function parseTab(value: string | null): PosTab {
  return POS_TAB_IDS.find((id) => id === value) ?? DEFAULT_POS_TAB;
}

export function PosView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseTab(searchParams.get(POS_TAB_PARAM));
  const activeIndex = POS_TAB_IDS.indexOf(activeTab);

  const selectTab = (tab: PosTab) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (tab === DEFAULT_POS_TAB) next.delete(POS_TAB_PARAM);
        else next.set(POS_TAB_PARAM, tab);

        return next;
      },
      { replace: true },
    );
  };

  return (
    <div className="flex flex-col w-full bg-surface min-h-full pb-32">
      <div className="sticky top-0 z-30 bg-surface/80 backdrop-blur-lg pt-2 pb-3 px-4 border-b border-surface-variant/10">
        <div className="relative flex p-1 bg-surface-variant/30 rounded-2xl shadow-inner">
          {/* Ghost container: the pill is exactly one tab wide and slides under the buttons. */}
          <div className="absolute inset-0 p-1 pointer-events-none">
            <div
              className="h-full bg-surface rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.08)] border border-surface-variant/20 transition-transform duration-300 ease-out"
              style={{
                width: `${TAB_WIDTH_PERCENT}%`,
                transform: `translateX(${activeIndex * 100}%)`,
              }}
            />
          </div>

          {POS_TAB_IDS.map((tab) => {
            const Icon = TAB_ICONS[tab];
            const isActive = tab === activeTab;

            return (
              <button
                key={tab}
                type="button"
                onClick={() => selectTab(tab)}
                className={`relative flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors z-10 active:scale-[0.98] ${
                  isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Icon className={`w-4 h-4 transition-transform ${isActive ? 'scale-110' : ''}`} />
                {POS_TAB_LABELS[tab]}
              </button>
            );
          })}
        </div>
      </div>

      <CancelOrderPanel />

      <div className="flex-1 mt-2">
        {activeTab === 'live' && <LiveCheckoutTab />}
        {activeTab === 'manual' && <ManualEntryTab />}
        {activeTab === 'ready' && <ReadyOrdersTab />}
      </div>
    </div>
  );
}
