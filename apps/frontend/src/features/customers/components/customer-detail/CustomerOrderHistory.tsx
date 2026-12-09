import { ShoppingBag } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../../../components/ui/Button';
import { FilterPills } from '../../../../components/ui/FilterPills';
import { InlineAlert } from '../../../../components/ui/InlineAlert';
import { Pagination } from '../../../../components/ui/Pagination';
import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ListSkeleton } from '../../../../components/ui/states/ListSkeleton';
import { can, useAuthStore } from '../../../auth/auth.store';
import { OrderCard } from '../../../orders/components/OrderCard';
import { OrderCardActions } from '../../../orders/components/OrderCardActions';
import { OrderQuickActionDialogs } from '../../../orders/components/OrderQuickActionDialogs';
import { useOrderQuickActions } from '../../../orders/components/useOrderQuickActions';
import type { useOrders } from '../../../orders/orders.hooks';
import type { OrderListItem } from '../../../orders/orders.types';
import { orderBalance, orderDetailActions } from '../../../orders/orders.utils';
import {
  CUSTOMER_ORDER_FILTERS,
  type CustomerOrderFilter,
  CUSTOMERS_MESSAGES as M,
} from '../../customers.constants';
import { customerOrderFilterQuery, formatDateTime } from '../../customers.utils';

interface CustomerOrderHistoryProps {
  orders: ReturnType<typeof useOrders>;
  onOpenOrder: (orderId: string) => void;
  onChanged: () => Promise<void>;
}

/** The customer's orders, filtered and paginated; collect and deliver from each card. */
export function CustomerOrderHistory({
  orders,
  onOpenOrder,
  onChanged,
}: Readonly<CustomerOrderHistoryProps>) {
  const auth = useAuthStore();
  const perms = {
    viewFinancials: can(auth, 'orders:view_financials'),
    confirmPayments: can(auth, 'payments:confirm'),
    deliver: can(auth, 'orders:deliver'),
    edit: false,
    cancel: false,
  };
  const [filter, setFilter] = useState<CustomerOrderFilter>('ALL');
  const quickActions = useOrderQuickActions(onChanged);

  const { data, isLoading, error, updateFilters, refresh } = orders;
  const list = data?.data ?? [];
  const pagination = data?.pagination;
  const isReady = !isLoading && !error;

  const changeFilter = (next: CustomerOrderFilter) => {
    setFilter(next);
    updateFilters({ ...customerOrderFilterQuery(next), page: 1 });
  };

  const renderActions = (order: OrderListItem) => {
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

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-base font-bold text-on-surface">{M.historyTitle}</h3>
        <FilterPills
          options={CUSTOMER_ORDER_FILTERS}
          value={filter}
          onChange={changeFilter}
          ariaLabel={M.ordersFilterLabel}
        />
      </div>

      {isReady && (
        <p className="text-xs font-semibold tabular-nums text-on-surface-variant">
          {M.ordersCount(pagination?.total ?? list.length, filter !== 'ALL')}
        </p>
      )}

      {isLoading && <ListSkeleton variant="card" rows={3} label={M.loadingOrders} />}

      {!isLoading && error && (
        <InlineAlert message={error.message} onRetry={() => void refresh()} />
      )}

      {isReady && list.length === 0 && (
        <EmptyState
          icon={ShoppingBag}
          title={
            CUSTOMER_ORDER_FILTERS.find((item) => item.value === filter)?.empty ?? M.historyEmpty
          }
          description={filter === 'ALL' ? M.historyEmptyHint : M.historyFilteredHint}
          action={
            filter !== 'ALL' && (
              <Button size="sm" variant="secondary" onClick={() => changeFilter('ALL')}>
                {M.viewAll}
              </Button>
            )
          }
        />
      )}

      {isReady && list.length > 0 && (
        <div className="space-y-3">
          {list.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onClick={onOpenOrder}
              showFinancials={perms.viewFinancials}
              hideCustomer
              timestampLabel={formatDateTime(order.createdAt)}
              actions={renderActions(order)}
            />
          ))}
        </div>
      )}

      {pagination && (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onChange={(page) => updateFilters({ page })}
        />
      )}

      <OrderQuickActionDialogs actions={quickActions} />
    </div>
  );
}
