import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { ErrorState } from '../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../components/ui/states/ListSkeleton';
import { usePanelParam } from '../../hooks/usePanelParam';
import { can, useAuthStore } from '../auth/auth.store';
import { OrderDetailPanel } from '../orders/components/order-detail/OrderDetailPanel';
import { OrderHistorySection } from '../orders/components/order-history/OrderHistorySection';
import { ORDER_PANEL_PARAM } from '../orders/orders.constants';
import { useOrders } from '../orders/orders.hooks';
import { EventPhoto } from './components/EventPhoto';
import { EventSchedule } from './components/EventSchedule';
import { EventStatusBadge } from './components/EventStatusBadge';
import { EventSummaryCards } from './components/EventSummaryCards';
import { EVENT_ORDER_FILTERS, EVENTS_MESSAGES, EVENTS_PATH } from './events.constants';
import { useEventDetail } from './events.hooks';
import { formatEventDate } from './events.utils';

const M = EVENTS_MESSAGES.detail;

/** An event or fair: photo, dates, totals and its orders (collect and deliver from each card). */
export function EventDetailView() {
  const { id = '' } = useParams<{ id: string }>();
  const auth = useAuthStore();
  const { event, isLoading, error, reload } = useEventDetail(id);
  const orders = useOrders({ eventId: id, page: 1 });
  const [selectedOrderId, setSelectedOrderId] = usePanelParam(ORDER_PANEL_PARAM);

  const refreshAll = async () => {
    await Promise.all([reload(), orders.refresh()]);
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <div className="mb-4">
        <Link
          to={EVENTS_PATH}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {M.back}
        </Link>
      </div>

      {isLoading && !event && <ListSkeleton variant="section" rows={2} label={M.loading} />}

      {!isLoading && error && !event && (
        <ErrorState message={error} onRetry={() => void reload()} />
      )}

      {event && (
        <div className="space-y-6">
          <div className="overflow-hidden rounded-2xl border border-surface-variant/25 bg-surface-container-lowest shadow-sm">
            <EventPhoto event={event} variant="header" />
            <div className="min-w-0 space-y-2.5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="wrap-break-word text-xl font-bold text-on-surface">{event.name}</h1>
                <EventStatusBadge status={event.status} />
              </div>
              <EventSchedule event={event} />
            </div>
          </div>

          <EventSummaryCards event={event} showFinancials={can(auth, 'orders:view_financials')} />

          <OrderHistorySection
            title={M.ordersTitle}
            orders={orders}
            filters={EVENT_ORDER_FILTERS}
            allKey="ALL"
            filterLabel={M.ordersFilterLabel}
            emptyHint={M.emptyHint}
            filteredHint={M.filteredHint}
            timestampOf={(order) => formatEventDate(order.createdAt)}
            onOpenOrder={setSelectedOrderId}
            onChanged={refreshAll}
          />
        </div>
      )}

      {selectedOrderId && (
        <OrderDetailPanel
          orderId={selectedOrderId}
          allowEditDelivered
          onClose={() => setSelectedOrderId(null)}
          onOrderUpdated={refreshAll}
        />
      )}
    </div>
  );
}
