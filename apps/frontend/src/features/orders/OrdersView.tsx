import { useState } from 'react';

import { OrderDetailDialog } from './components/OrderDetailDialog';
import { OrdersListTab } from './components/OrdersListTab';
import { ReadyOrdersTab } from './components/ReadyOrdersTab';

type Tab = 'ready' | 'all';

export function OrdersView() {
  const [activeTab, setActiveTab] = useState<Tab>('ready');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      {/* App Header & Navigation Tabs */}
      <header className="bg-primary text-white pt-4 shadow-md sticky top-0 z-20">
        <div className="px-4 mb-4 flex justify-between items-center">
          <h1 className="text-xl font-bold">Pedidos</h1>
        </div>

        <nav className="flex px-4 gap-6 border-b border-white/20">
          <button
            onClick={() => setActiveTab('ready')}
            className={`pb-3 px-1 text-sm font-medium transition-all relative ${
              activeTab === 'ready' ? 'text-white' : 'text-white/70 hover:text-white/90'
            }`}
          >
            Listos para entrega
            {activeTab === 'ready' && (
              <span className="absolute bottom-0 left-0 w-full h-0.5 bg-white rounded-t-full" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('all')}
            className={`pb-3 px-1 text-sm font-medium transition-all relative ${
              activeTab === 'all' ? 'text-white' : 'text-white/70 hover:text-white/90'
            }`}
          >
            Todos los pedidos
            {activeTab === 'all' && (
              <span className="absolute bottom-0 left-0 w-full h-0.5 bg-white rounded-t-full" />
            )}
          </button>
        </nav>
      </header>

      {/* Main Content Area */}
      <section className="flex-1 overflow-hidden flex flex-col">
        {activeTab === 'ready' ? (
          // Asume que ReadyOrdersTab maneja su propio scroll internamente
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
