import { PackageSearch } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { Pagination } from '../../../../components/ui/Pagination';
import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../../../components/ui/states/ListSkeleton';
import { usePanelParam } from '../../../../hooks/usePanelParam';
import { can, useAuthStore } from '../../../auth/auth.store';
import { ORDER_PANEL_PARAM } from '../../orders.constants';
import { useOrders } from '../../orders.hooks';
import type { OrderListItem } from '../../orders.types';
import { orderBalance, orderDetailActions } from '../../orders.utils';
import { OrderCard } from '../OrderCard';
import { OrderCardActions } from '../OrderCardActions';
import { OrderDetailPanel } from '../order-detail/OrderDetailPanel';
import { OrderQuickActionDialogs } from '../OrderQuickActionDialogs';
import { useOrderQuickActions } from '../useOrderQuickActions';
import { OrderFilters } from './OrderFilters';
import { ORDERS_LIST_MESSAGES as M } from './orders-list.constants';
import { useOrdersListFilters } from './useOrdersListFilters';

/** Every order, filtered and paginated; collect and deliver from the card, the rest in the panel. */
export function OrdersListTab() {
  const auth = useAuthStore();
  const perms = {
    viewFinancials: can(auth, 'orders:view_financials'),
    confirmPayments: can(auth, 'payments:confirm'),
    deliver: can(auth, 'orders:deliver'),
    edit: false,
    cancel: false,
  };

  const { data, isLoading, error, isOffline, filters, updateFilters, refresh } = useOrders();
  const list = useOrdersListFilters(filters, updateFilters);
  const quickActions = useOrderQuickActions(refresh);
  const [selectedOrderId, setSelectedOrderId] = usePanelParam(ORDER_PANEL_PARAM);

  const renderCardActions = (order: OrderListItem) => {
    const actions = orderDetailActions(order, orderBalance(order.total, order.paidAmount), perms);
    if (!actions.canPay && !actions.canDeliver) return undefined;
    return (
      <OrderCardActions
        order={order}
        actions={actions}
        onPay={quickActions.openPay}
        onDeliver={quickActions.openDeliver}
      />
    );
  };

  const totalCount = data?.pagination.total ?? data?.data.length ?? 0;

  return (
    <div className="flex flex-col">
      {isOffline && (
        <output className="mb-4 block rounded-xl border border-amber-200 bg-amber-100 py-2 text-center text-xs font-bold text-amber-900">
          {M.offline}
        </output>
      )}

      <OrderFilters
        searchValue={list.searchValue}
        onSearchChange={list.setSearchValue}
        selectedDate={list.selectedDate}
        onDateChange={list.changeDate}
        filters={filters}
        quickView={list.quickView}
        onQuickViewChange={list.changeQuickView}
        onStatusSelect={list.selectStatus}
        onDeliveryChange={list.changeDelivery}
        isLoading={isLoading && !isOffline}
      />

      {!error && !isLoading && data && (
        <p className="mb-3 text-xs font-semibold tabular-nums text-on-surface-variant">
          {M.count(totalCount, list.hasActiveFilters)}
        </p>
      )}

      <div className="flex flex-col gap-3">
        {error && !isOffline && (
          <ErrorState message={error.message} onRetry={() => void refresh()} />
        )}

        {!error && isLoading && !data && <ListSkeleton variant="card" rows={4} label={M.loading} />}

        {!error && !isLoading && data?.data.length === 0 && (
          <EmptyState
            icon={PackageSearch}
            title={list.hasActiveFilters ? M.emptyFilteredTitle : M.emptyTitle}
            description={list.hasActiveFilters ? M.emptyFilteredDescription : M.emptyDescription}
            action={
              list.hasActiveFilters && (
                <Button size="sm" variant="secondary" onClick={list.clear}>
                  {M.clearFilters}
                </Button>
              )
            }
          />
        )}

        {!error && data && data.data.length > 0 && (
          <>
            {data.data.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                showFinancials={perms.viewFinancials}
                onClick={setSelectedOrderId}
                actions={renderCardActions(order)}
              />
            ))}

            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              onChange={(page) => updateFilters({ page })}
            />
          </>
        )}
      </div>

      <OrderQuickActionDialogs actions={quickActions} />

      {selectedOrderId && (
        <OrderDetailPanel
          orderId={selectedOrderId}
          allowEditDelivered
          onClose={() => setSelectedOrderId(null)}
          onOrderUpdated={() => void refresh()}
        />
      )}
    </div>
  );
}
