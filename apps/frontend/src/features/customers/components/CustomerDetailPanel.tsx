import { Calendar, Package, Phone, Sparkles, User, X } from 'lucide-react';

import { ErrorState } from '../../../components/ui/states/ErrorState';
import {
  CUSTOMERS_MESSAGES,
  NEW_CUSTOMER_ORDERS,
  RECURRENT_MIN_ORDERS,
} from '../customers.constants';
import { useCustomerDetail } from '../customers.hooks';
import { formatCurrency, formatDate, formatDateTime, formatOrderNumber } from '../customers.utils';
import { CustomerDetailSkeleton } from './CustomerDetailSkeleton';
import { OrderStatusBadge } from './OrderStatusBadge';

type CustomerDetailPanelProps = {
  phone: string | null;
  onClose: () => void;
};

type MetricProps = { icon: typeof Package; label: string; value: string };

function Metric({ icon: Icon, label, value }: Readonly<MetricProps>) {
  return (
    <div className="bg-surface-container-lowest rounded-2xl p-3.5 border border-surface-variant/20 shadow-sm flex flex-col">
      <div className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
        <Icon className="w-3.5 h-3.5" />
        <span>{label}</span>
      </div>
      <span className="text-sm font-bold text-on-surface mt-1.5 truncate">{value}</span>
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
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
        {CUSTOMERS_MESSAGES.newCustomer}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-surface-variant/30 text-on-surface-variant">
      {CUSTOMERS_MESSAGES.noPaidOrders}
    </span>
  );
}

export function CustomerDetailPanel({ phone, onClose }: Readonly<CustomerDetailPanelProps>) {
  const { data: customer, isLoading, error, retry } = useCustomerDetail(phone);

  if (phone === null) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center text-on-surface-variant bg-surface-container-low rounded-2xl border border-surface-variant/20 h-full">
        <User className="w-12 h-12 text-surface-variant mb-2" />
        <p className="font-semibold text-on-surface">{CUSTOMERS_MESSAGES.selectCustomerTitle}</p>
        <p className="text-xs text-on-surface-variant mt-1 max-w-xs">
          {CUSTOMERS_MESSAGES.selectCustomerHint}
        </p>
      </div>
    );
  }

  if (isLoading) return <CustomerDetailSkeleton />;
  if (error) return <ErrorState message={error.message} onRetry={retry} />;
  if (!customer) return null;

  return (
    <div className="flex flex-col gap-4 w-full" data-testid="customer-detail-panel">
      <div className="bg-surface-container-lowest rounded-2xl p-5 border border-surface-variant/20 shadow-sm relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-xl text-on-surface-variant/60 hover:text-on-surface hover:bg-surface-variant/20 transition-colors"
          aria-label={CUSTOMERS_MESSAGES.closeDetail}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-3.5 pr-8">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <User className="w-7 h-7" />
          </div>

          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-on-surface truncate">
              {customer.name ?? CUSTOMERS_MESSAGES.noNameDetail}
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-on-surface-variant mt-0.5">
              <Phone className="w-3.5 h-3.5" />
              <span className="font-medium tracking-wide">+{customer.phone}</span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <CustomerSegment totalOrders={customer.totalOrders} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Metric
          icon={Package}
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

      <div className="bg-surface-container-lowest rounded-2xl p-4 border border-surface-variant/20 shadow-sm flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-surface-variant/20 mb-2">
          <h3 className="text-sm font-bold text-on-surface">{CUSTOMERS_MESSAGES.historyTitle}</h3>
          <span className="text-xs text-on-surface-variant font-medium">
            Últimos {customer.orders.length} pedidos
          </span>
        </div>

        {customer.orders.length === 0 ? (
          <div className="py-8 text-center text-on-surface-variant text-xs">
            {CUSTOMERS_MESSAGES.historyEmpty}
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-surface-variant/15">
            {customer.orders.map((order) => (
              <li key={order.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex flex-col gap-0.5">
                  <span className="font-bold text-sm text-on-surface">
                    Pedido {formatOrderNumber(order)}
                  </span>
                  <span className="text-on-surface-variant text-[11px]">
                    {formatDate(order.createdAt)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <OrderStatusBadge status={order.status} />
                  {/* RF-HU09-3: totals only arrive with orders:view_financials. */}
                  {order.total !== undefined && (
                    <span className="font-bold text-sm text-primary min-w-17.5 text-right">
                      {formatCurrency(order.total)}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
