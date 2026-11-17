import { History, ClipboardList, Store, type LucideIcon } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

import { TodayOrdersTab } from './components/TodayOrdersTab';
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
  orders: ClipboardList,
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
      <div className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md pt-3 pb-4 px-4 border-b border-surface-variant/20 shadow-sm">
        <h1 className="font-display text-xl font-bold text-on-surface mb-3 px-1">
          Caja y Registro
        </h1>

        <div className="relative flex p-1 bg-surface-variant/30 rounded-xl">
          <div className="absolute inset-0 p-1 pointer-events-none">
            <div
              className="h-full bg-surface rounded-lg shadow-sm ring-1 ring-black/5 transition-transform duration-300 ease-out"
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
                className={`relative flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all z-10 active:scale-[0.97] ${
                  isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Icon className={`w-4 h-4 transition-transform ${isActive ? 'scale-110' : ''}`} />
                <span className="hidden sm:inline">{POS_TAB_LABELS[tab]}</span>
                <span className="sm:hidden">{POS_TAB_LABELS[tab].split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 mt-2">
        {activeTab === 'live' && <LiveCheckoutTab />}
        {activeTab === 'manual' && <ManualEntryTab />}
        {activeTab === 'orders' && <TodayOrdersTab />}
      </div>
    </div>
  );
}
