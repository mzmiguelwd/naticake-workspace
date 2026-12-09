import { PageHeader } from '../../components/ui/PageHeader';
import { ORDERS_LIST_MESSAGES as M } from './components/orders-list/orders-list.constants';
import { OrdersListTab } from './components/orders-list/OrdersListTab';

export function OrdersView() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col px-4 py-6 pb-24">
      <PageHeader title={M.pageTitle} description={M.pageDescription} />

      <OrdersListTab />
    </div>
  );
}
