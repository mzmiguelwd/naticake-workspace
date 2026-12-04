import { PageHeader } from '../../components/ui/PageHeader';
import { OrdersListTab } from './components/OrdersListTab';

export function OrdersView() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col px-4 py-6 pb-24">
      <PageHeader
        title="Pedidos"
        description="Consulta el historial completo de pedidos, filtra por estado y revisa el detalle de cada orden."
      />

      <OrdersListTab />
    </div>
  );
}
