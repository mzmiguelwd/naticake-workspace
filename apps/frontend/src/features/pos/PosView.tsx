import { ClipboardList, History, Store, type LucideIcon } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

import { BulkEntryTab } from './components/bulk-entry/BulkEntryTab';
import { useBulkEntryStore } from './components/bulk-entry/bulk-entry.store';
import { LiveCheckoutTab } from './components/checkout/LiveCheckoutTab';
import { TodayOrdersTab } from './components/today-orders/TodayOrdersTab';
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

  const bulkDraftUnits = useBulkEntryStore((state) =>
    Object.values(state.quantities).reduce((sum, qty) => sum + qty, 0),
  );

  const selectTab = (tab: PosTab) => {
    if (tab === activeTab) return;

    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (tab === DEFAULT_POS_TAB) next.delete(POS_TAB_PARAM);
        else next.set(POS_TAB_PARAM, tab);
        return next;
      },
      { replace: true },
    );

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  return (
    <div className="flex min-h-full w-full flex-col bg-surface">
      <div className="mx-auto w-full max-w-4xl px-4 pb-2 pt-4 sm:pb-4 sm:pt-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">Caja</h1>
        <p className="mt-1 hidden text-sm text-on-surface-variant sm:block">
          Registra ventas en mostrador, cargas en bloque y gestiona los pedidos del día.
        </p>
      </div>

      {/* Offset by the fixed global header height + iOS safe area */}
      <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-30 border-b border-surface-variant/20 bg-surface/95 py-2.5 shadow-sm backdrop-blur-md">
        <div className="mx-auto w-full max-w-4xl px-4">
          <div
            role="tablist"
            aria-label="Secciones de caja"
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

            {POS_TAB_IDS.map((tab) => {
              const Icon = TAB_ICONS[tab];
              const isActive = tab === activeTab;

              return (
                <button
                  key={tab}
                  id={`pos-tab-${tab}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`pos-panel-${tab}`}
                  onClick={() => selectTab(tab)}
                  className={`relative z-10 flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-bold transition-all active:scale-[0.97] ${
                    isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon
                    aria-hidden="true"
                    className={`h-4 w-4 transition-transform ${isActive ? 'scale-110' : ''}`}
                  />
                  <span className="hidden sm:inline">{POS_TAB_LABELS[tab]}</span>
                  <span className="sm:hidden">{POS_TAB_LABELS[tab].split(' ')[0]}</span>
                  {tab === 'manual' && bulkDraftUnits > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold tabular-nums text-on-primary">
                      {bulkDraftUnits}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div
        id={`pos-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`pos-tab-${activeTab}`}
        className="mx-auto mt-2 w-full max-w-4xl flex-1"
      >
        {activeTab === 'live' && <LiveCheckoutTab />}
        {activeTab === 'manual' && <BulkEntryTab />}
        {activeTab === 'orders' && <TodayOrdersTab />}
      </div>
    </div>
  );
}
