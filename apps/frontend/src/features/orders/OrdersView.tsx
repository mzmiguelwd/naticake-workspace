import { useState } from 'react';
import { CheckCircle2, Package } from 'lucide-react';

import { PageHeader } from '../../components/ui/PageHeader';
import { OrderDetailDialog } from './components/OrderDetailDialog';
import { OrdersListTab } from './components/OrdersListTab';
import { ReadyOrdersTab } from './components/ReadyOrdersTab';

type Tab = 'ready' | 'all';

export function OrdersView() {
  const [activeTab, setActiveTab] = useState<Tab>('ready');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col px-4 py-6 pb-24">
      <PageHeader
        title="Gestión de Pedidos"
        description="Controla entregas listas, agenda del día e historial completo."
      />

      {/* Navegación por pestañas */}
      <nav
        role="tablist"
        aria-label="Secciones de pedidos"
        className="mb-5 flex gap-6 border-b border-surface-variant/25"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ready'}
          onClick={() => setActiveTab('ready')}
          className={`relative flex items-center gap-2 px-1 pb-3 text-sm font-bold transition-colors ${
            activeTab === 'ready' ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Listos para entrega
          {activeTab === 'ready' && (
            <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-t-full bg-primary" />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'all'}
          onClick={() => setActiveTab('all')}
          className={`relative flex items-center gap-2 px-1 pb-3 text-sm font-bold transition-colors ${
            activeTab === 'all' ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <Package className="h-4 w-4" aria-hidden="true" />
          Todos los pedidos
          {activeTab === 'all' && (
            <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-t-full bg-primary" />
          )}
        </button>
      </nav>

      {/* Contenido de la pestaña activa */}
      <section className="flex flex-1 flex-col">
        {activeTab === 'ready' ? (
          <ReadyOrdersTab />
        ) : (
          <OrdersListTab onOrderClick={setSelectedOrderId} />
        )}
      </section>

      {selectedOrderId && (
        <OrderDetailDialog orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} />
      )}
    </div>
  );
}
