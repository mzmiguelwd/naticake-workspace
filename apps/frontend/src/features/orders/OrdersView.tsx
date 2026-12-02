import { useState } from 'react';

import { PageHeader } from '../../components/ui/PageHeader';
import { OrderDetailDialog } from './components/OrderDetailDialog';
import { OrdersListTab } from './components/OrdersListTab';

export function OrdersView() {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col px-4 py-6 pb-24">
      <PageHeader
        title="Pedidos"
        description="Consulta el historial completo de pedidos, filtra por estado y revisa el detalle de cada orden."
      />

      <OrdersListTab onOrderClick={setSelectedOrderId} />

      {selectedOrderId && (
        <OrderDetailDialog orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} />
      )}
    </div>
  );
}
