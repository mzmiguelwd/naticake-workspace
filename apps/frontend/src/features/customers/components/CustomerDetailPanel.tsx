import { ArrowLeft, Calendar, Package, Phone, ShoppingBag, Sparkles, User, X } from 'lucide-react';

import { EmptyState } from '../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../components/ui/states/ErrorState';
import {
  CUSTOMERS_MESSAGES,
  NEW_CUSTOMER_ORDERS,
  RECURRENT_MIN_ORDERS,
} from '../customers.constants';
import { useCustomerDetail } from '../customers.hooks';
import { formatDate, formatDateTime, formatOrderNumber } from '../customers.utils';
import { CustomerDetailSkeleton } from './CustomerDetailSkeleton';
import { OrderStatusBadge } from './OrderStatusBadge';
import { formatCurrency } from '../../../utils/currency';

type CustomerDetailPanelProps = { phone: string | null; onClose: () => void };
type MetricProps = { icon: typeof Package; label: string; value: string };

function Metric({ icon: Icon, label, value }: Readonly<MetricProps>) {
  return (
    <div className="bg-surface-container-lowest rounded-xl p-4 border border-surface-variant/20 shadow-sm flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
        <Icon className="w-4 h-4 shrink-0 text-primary/70" aria-hidden="true" />
        <span>{label}</span>
      </div>
      <span className="text-base font-bold tabular-nums text-on-surface truncate">{value}</span>
    </div>
  );
}

function CustomerSegment({ totalOrders }: Readonly<{ totalOrders: number }>) {
  if (totalOrders >= RECURRENT_MIN_ORDERS) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-tertiary/10 text-tertiary border border-tertiary/20">
        <Sparkles className="w-3 h-3" />
        {CUSTOMERS_MESSAGES.recurrentCustomer}
      </span>
    );
  }
  if (totalOrders === NEW_CUSTOMER_ORDERS) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
        {CUSTOMERS_MESSAGES.newCustomer}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-surface-variant/30 text-on-surface-variant">
      {CUSTOMERS_MESSAGES.noPaidOrders}
    </span>
  );
}

export function CustomerDetailPanel({ phone, onClose }: Readonly<CustomerDetailPanelProps>) {
  const { data: customer, isLoading, error, retry } = useCustomerDetail(phone);

  if (phone === null) {
    return (
      <div className="w-full">
        <EmptyState
          icon={User}
          title={CUSTOMERS_MESSAGES.selectCustomerTitle}
          description={CUSTOMERS_MESSAGES.selectCustomerHint}
        />
      </div>
    );
  }

  if (isLoading) return <CustomerDetailSkeleton />;
  if (error) return <ErrorState message={error.message} onRetry={retry} />;
  if (!customer) return null;

  return (
    <div className="flex flex-col gap-4 w-full" data-testid="customer-detail-panel">
      <button
        type="button"
        onClick={onClose}
        className="inline-flex w-fit items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-variant/20 hover:text-on-surface active:scale-95 lg:hidden"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Volver a clientes</span>
      </button>

      {/* Header Profile */}
      <div className="bg-surface-container-lowest rounded-2xl p-5 border border-surface-variant/25 shadow-sm relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 hidden p-2 rounded-full text-on-surface-variant/60 hover:text-on-surface hover:bg-surface-variant/20 transition-colors active:scale-95 lg:inline-flex"
          aria-label={CUSTOMERS_MESSAGES.closeDetail}
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-4 lg:pr-10">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
            <User className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-xl font-bold text-on-surface truncate">
              {customer.name ?? CUSTOMERS_MESSAGES.noNameDetail}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span className="flex items-center gap-1.5 text-sm font-medium tabular-nums text-on-surface-variant">
                <Phone className="w-4 h-4 shrink-0 opacity-70" aria-hidden="true" />+
                {customer.phone}
              </span>
              <CustomerSegment totalOrders={customer.totalOrders} />
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Metric
          icon={ShoppingBag}
          label={CUSTOMERS_MESSAGES.paidOrders}
          value={String(customer.totalOrders)}
        />
        <Metric
          icon={Calendar}
          label={CUSTOMERS_MESSAGES.firstOrder}
          value={formatDateTime(customer.firstOrderAt)}
        />
        <Metric
          icon={Calendar}
          label={CUSTOMERS_MESSAGES.lastOrder}
          value={formatDateTime(customer.lastOrderAt)}
        />
      </div>

      {/* History */}
      <div className="bg-surface-container-lowest rounded-2xl p-5 border border-surface-variant/25 shadow-sm flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-surface-variant/20 mb-4">
          <h3 className="text-base font-bold text-on-surface flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" aria-hidden="true" />{' '}
            {CUSTOMERS_MESSAGES.historyTitle}
          </h3>
          <span className="text-xs text-on-surface-variant font-bold tabular-nums bg-surface-variant/20 px-2.5 py-1 rounded-lg">
            Últimos {customer.orders.length}
          </span>
        </div>

        {customer.orders.length === 0 ? (
          <div className="py-8 text-center text-on-surface-variant text-sm font-medium">
            {CUSTOMERS_MESSAGES.historyEmpty}
          </div>
        ) : (
          <div className="flex flex-col gap-4 border-l-2 border-surface-variant/30 ml-2 pl-4 pb-2 text-sm relative">
            {customer.orders.map((order, index) => (
              <div key={order.id} className="relative flex items-center justify-between gap-4">
                <div
                  className={`absolute -left-5.75 top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-surface-container-lowest ${index === 0 ? 'bg-primary' : 'bg-surface-variant/50'}`}
                />

                <div className="flex flex-col gap-1">
                  <span className="font-bold text-sm text-on-surface">
                    Pedido {formatOrderNumber(order)}
                  </span>
                  <span className="text-on-surface-variant font-medium text-xs">
                    {formatDate(order.createdAt)}
                  </span>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <OrderStatusBadge status={order.status} />
                  {order.total !== undefined && (
                    <span className="font-black text-sm tabular-nums text-primary">
                      {formatCurrency(order.total)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
