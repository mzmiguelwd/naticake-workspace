import { CancelOrderPanel } from './components/CancelOrderPanel';
import { useState } from 'react';
import { Store, History } from 'lucide-react';

import { LiveCheckoutTab } from './components/LiveCheckoutTab';
import { ManualEntryTab } from './components/ManualEntryTab';

type TabState = 'live' | 'manual';

export function PosView() {
  const [activeTab, setActiveTab] = useState<TabState>('live');

  return (
    <div className="flex flex-col w-full bg-surface min-h-full pb-32">
      {/* HEADER & SEGMENTED CONTROL (Sticky) */}
      <div className="sticky top-0 z-30 bg-surface/80 backdrop-blur-lg pt-2 pb-3 px-4 border-b border-surface-variant/10">
        {/* Contenedor principal con sombra interior para dar profundidad al riel */}
        <div className="relative flex p-1 bg-surface-variant/30 rounded-2xl shadow-inner">
          {/* Contenedor absoluto fantasma: garantiza que la píldora mida exactamente la mitad */}
          <div className="absolute inset-0 p-1 pointer-events-none">
            <div
              className={`w-1/2 h-full bg-surface rounded-xl shadow-[0_2px_8px_rgba(0,0,0,0.08)] border border-surface-variant/20 transition-transform duration-300 ease-out ${
                activeTab === 'manual' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
          </div>

          <button
            onClick={() => setActiveTab('live')}
            className={`relative flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-colors z-10 active:scale-[0.98] ${
              activeTab === 'live'
                ? 'text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Store
              className={`w-4 h-4 transition-transform ${activeTab === 'live' ? 'scale-110' : ''}`}
            />
            Mostrador
          </button>

          <button
            onClick={() => setActiveTab('manual')}
            className={`relative flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-colors z-10 active:scale-[0.98] ${
              activeTab === 'manual'
                ? 'text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <History
              className={`w-4 h-4 transition-transform ${activeTab === 'manual' ? 'scale-110' : ''}`}
            />
            Manual
          </button>
        </div>
      </div>

      <CancelOrderPanel />

      {/* CONDITIONAL TAB RENDERING */}
      <div className="flex-1 mt-2">
        {activeTab === 'live' ? <LiveCheckoutTab /> : <ManualEntryTab />}
      </div>
    </div>
  );
}
