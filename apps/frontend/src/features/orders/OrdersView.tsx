import { useState } from 'react';
import { Package, CheckCircle2 } from 'lucide-react';

import { OrderDetailDialog } from './components/OrderDetailDialog';
import { OrdersListTab } from './components/OrdersListTab';
import { ReadyOrdersTab } from './components/ReadyOrdersTab';

type Tab = 'ready' | 'all';

export function OrdersView() {
  const [activeTab, setActiveTab] = useState<Tab>('ready');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  return (
    <main className="flex flex-col min-h-screen bg-surface">
      {/* App Header & Navigation Tabs */}
      <header className="sticky top-0 z-20 bg-surface/80 backdrop-blur-md border-b border-surface-variant/20 pt-4 pb-0">
        <div className="px-4 mb-3">
          <h1 className="font-display text-xl font-bold text-on-surface">Gestión de Pedidos</h1>
        </div>

        <nav className="flex px-4 gap-6">
          <button
            onClick={() => setActiveTab('ready')}
            className={`flex items-center gap-2 pb-3 px-1 text-sm font-bold transition-all relative ${
              activeTab === 'ready'
                ? 'text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            Listos para entrega
            {activeTab === 'ready' && (
              <span className="absolute bottom-0 left-0 w-full h-1 bg-primary rounded-t-full" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('all')}
            className={`flex items-center gap-2 pb-3 px-1 text-sm font-bold transition-all relative ${
              activeTab === 'all' ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Package className="w-4 h-4" />
            Todos los pedidos
            {activeTab === 'all' && (
              <span className="absolute bottom-0 left-0 w-full h-1 bg-primary rounded-t-full" />
            )}
          </button>
        </nav>
      </header>

      {/* Main Content Area */}
      <section className="flex-1 flex flex-col bg-surface-container-lowest">
        {activeTab === 'ready' ? (
          <ReadyOrdersTab />
        ) : (
          <OrdersListTab onOrderClick={setSelectedOrderId} />
        )}
      </section>

      {/* Order Detail Modal */}
      {selectedOrderId && (
        <OrderDetailDialog orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} />
      )}
    </main>
  );
}
