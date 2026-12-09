import { ClipboardList } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPills } from '../../../../components/ui/FilterPills';
import { SearchInput } from '../../../../components/ui/SearchInput';
import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../../../components/ui/states/ListSkeleton';
import { usePanelParam } from '../../../../hooks/usePanelParam';
import { useCan } from '../../../auth/auth.store';
import { CancelOrderDialog } from '../../../orders/components/CancelOrderDialog';
import { EditOrderDialog } from '../../../orders/components/edit-order/EditOrderDialog';
import { OrderCard } from '../../../orders/components/OrderCard';
import { OrderDetailPanel } from '../../../orders/components/order-detail/OrderDetailPanel';
import { RecordPaymentDialog } from '../../../orders/components/RecordPaymentDialog';
import { FIRST_PAGE, ORDER_PANEL_PARAM } from '../../../orders/orders.constants';
import { useOrders } from '../../../orders/orders.hooks';
import type { OrderDetail, OrderListItem } from '../../../orders/orders.types';
import { TODAY_ORDERS_MESSAGES as M } from './today-orders.constants';
import {
  countTodayFilters,
  filterAndSortTodayOrders,
  getCustomerDisplayLabel,
  getTodayDateRange,
  matchesTodayFilter,
  TODAY_FILTER_KEYS,
  type TodayFilterKey,
  todayOrderActions,
} from './today-orders.utils';
import { TodayOrderActions } from './TodayOrderActions';
import { useTodayOrderActions } from './useTodayOrderActions';

const EMPTY_ORDERS: OrderListItem[] = [];

/** Caja's operational view: today's orders, each with its next action. */
export function TodayOrdersTab() {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<TodayFilterKey>('ALL');
  const [selectedOrderId, setSelectedOrderId] = usePanelParam(ORDER_PANEL_PARAM);
  const [orderToEdit, setOrderToEdit] = useState<OrderDetail | null>(null);

  const permissions = {
    canViewFinancials: useCan('orders:view_financials'),
    canConfirmPayments: useCan('payments:confirm'),
    canDeliverOrders: useCan('orders:deliver'),
    canAdvanceOrders: useCan('orders:advance_kitchen'),
  };

  const initialFilters = useMemo(() => ({ ...getTodayDateRange(), page: FIRST_PAGE }), []);
  const { data, isLoading, error, refresh } = useOrders(initialFilters);
  const orders = data?.data ?? EMPTY_ORDERS;
  const actions = useTodayOrderActions(refresh);

  const filterOptions = useMemo(() => {
    const counts = countTodayFilters(orders);
    return TODAY_FILTER_KEYS.map((key) => ({
      value: key,
      label: M.filterWithCount(M.filters[key], counts[key]),
    }));
  }, [orders]);

  const visibleOrders = useMemo(
    () =>
      filterAndSortTodayOrders(orders, search).filter((order) =>
        matchesTodayFilter(order, activeFilter),
      ),
    [orders, search, activeFilter],
  );

  const renderOrders = () => {
    if (isLoading && !data) return <ListSkeleton variant="card" rows={4} label={M.loading} />;
    if (error && !data)
      return <ErrorState message={error.message} onRetry={() => void refresh()} />;

    if (visibleOrders.length === 0) {
      const hasNoOrdersToday = orders.length === 0;
      return (
        <EmptyState
          icon={ClipboardList}
          title={hasNoOrdersToday ? M.emptyTitle : M.noResultsTitle}
          description={hasNoOrdersToday ? M.emptyDescription : M.noResultsDescription}
        />
      );
    }

    return (
      <div className="space-y-3">
        {visibleOrders.map((order) => {
          const available = todayOrderActions(order, permissions);
          return (
            <OrderCard
              key={order.id}
              order={order}
              onClick={setSelectedOrderId}
              actions={
                available && (
                  <TodayOrderActions
                    order={order}
                    actions={available}
                    busyAction={actions.busyAction}
                    onAdvance={(target, to) => void actions.advance(target, to)}
                    onNotify={(target) => void actions.notify(target)}
                    onPay={actions.openPay}
                    onDeliver={(target) => void actions.deliver(target)}
                  />
                )
              }
            />
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col pb-24 animate-in fade-in slide-in-from-left-2 duration-300">
      <div className="px-4 py-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={M.searchPlaceholder}
          ariaLabel={M.searchLabel}
        />
      </div>

      <FilterPills
        value={activeFilter}
        onChange={setActiveFilter}
        options={filterOptions}
        ariaLabel={M.filterLabel}
        className="px-4 pt-1"
      />

      <div className="mt-4 px-4">{renderOrders()}</div>

      {selectedOrderId && (
        <OrderDetailPanel
          orderId={selectedOrderId}
          allowEditDelivered
          onOrderUpdated={refresh}
          onClose={() => setSelectedOrderId(null)}
          onEdit={(order) => {
            setSelectedOrderId(null);
            setOrderToEdit(order);
          }}
          onCancel={(order) => {
            setSelectedOrderId(null);
            actions.openCancel({ id: order.id, orderNumber: order.orderNumber });
          }}
        />
      )}

      {orderToEdit && (
        <EditOrderDialog
          order={orderToEdit}
          onClose={() => setOrderToEdit(null)}
          onUpdated={refresh}
        />
      )}

      {actions.cancel.order && (
        <CancelOrderDialog
          orderNumber={actions.cancel.order.orderNumber}
          isCanceling={actions.cancel.isCanceling}
          error={actions.cancel.error}
          onClose={actions.closeCancel}
          onConfirm={(reason, refundConfirmed) =>
            void actions.confirmCancel(reason, refundConfirmed)
          }
        />
      )}

      {actions.pay.order && (
        <RecordPaymentDialog
          orderNumber={actions.pay.order.orderNumber}
          customerLabel={getCustomerDisplayLabel(actions.pay.order)}
          customerPhone={actions.pay.order.customerPhone}
          total={actions.pay.order.total ?? 0}
          paidAmount={actions.pay.order.paidAmount ?? 0}
          isSubmitting={actions.pay.isSubmitting}
          error={actions.pay.error}
          onClose={actions.closePay}
          onConfirm={(payments) => void actions.confirmPay(payments)}
        />
      )}
    </div>
  );
}
