import { ArrowLeft, User } from 'lucide-react';
import { useEffect } from 'react';

import { EmptyState } from '../../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../../components/ui/states/ErrorState';
import { usePanelParam } from '../../../../hooks/usePanelParam';
import { can, useAuthStore } from '../../../auth/auth.store';
import { OrderDetailPanel } from '../../../orders/components/order-detail/OrderDetailPanel';
import { OrderHistorySection } from '../../../orders/components/order-history/OrderHistorySection';
import { ORDER_PANEL_PARAM } from '../../../orders/orders.constants';
import { useOrders } from '../../../orders/orders.hooks';
import { CUSTOMER_ORDER_FILTERS, CUSTOMERS_MESSAGES as M } from '../../customers.constants';
import { useCustomerDetail } from '../../customers.hooks';
import { formatDateTime } from '../../customers.utils';
import { CustomerDetailSkeleton } from './CustomerDetailSkeleton';
import { CustomerMetrics } from './CustomerMetrics';
import { CustomerProfileCard } from './CustomerProfileCard';
import { EditCustomerDialog } from './EditCustomerDialog';
import { useCustomerEdit } from './useCustomerEdit';

interface CustomerDetailPanelProps {
  phone: string | null;
  onClose: () => void;
  onCustomerUpdated: (nextPhone: string) => void;
}

function CustomerDetailContent({
  phone,
  onClose,
  onCustomerUpdated,
}: Readonly<CustomerDetailPanelProps & { phone: string }>) {
  const auth = useAuthStore();
  const { data: customer, isLoading, error, retry: refreshCustomer } = useCustomerDetail(phone);
  const orders = useOrders({ customerPhone: phone, page: 1 });
  const [selectedOrderId, setSelectedOrderId] = usePanelParam(ORDER_PANEL_PARAM);
  const edit = useCustomerEdit({
    phone,
    onPhoneChanged: onCustomerUpdated,
    onSameCustomerUpdated: refreshCustomer,
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const refreshAll = async () => {
    refreshCustomer();
    await orders.refresh();
  };

  if (isLoading) return <CustomerDetailSkeleton />;
  if (error) return <ErrorState message={error.message} onRetry={refreshCustomer} />;
  if (!customer) return null;

  return (
    <div className="flex w-full flex-col gap-5" data-testid="customer-detail-panel">
      <button
        type="button"
        onClick={onClose}
        className="inline-flex w-fit items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-variant/20 hover:text-on-surface active:scale-95 lg:hidden"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{M.backToList}</span>
      </button>

      <CustomerProfileCard
        customer={customer}
        canEdit={can(auth, 'customers:manage')}
        onEdit={edit.open}
        onClose={onClose}
      />
      <CustomerMetrics customer={customer} />
      <OrderHistorySection
        title={M.historyTitle}
        headingLevel="h3"
        orders={orders}
        filters={CUSTOMER_ORDER_FILTERS}
        allKey="ALL"
        filterLabel={M.ordersFilterLabel}
        emptyHint={M.historyEmptyHint}
        filteredHint={M.historyFilteredHint}
        timestampOf={(order) => formatDateTime(order.createdAt)}
        hideCustomer
        onOpenOrder={setSelectedOrderId}
        onChanged={refreshAll}
      />

      {edit.isOpen && (
        <EditCustomerDialog
          currentName={customer.name}
          currentPhone={customer.phone}
          isSubmitting={edit.isSubmitting}
          error={edit.error}
          onClose={edit.close}
          onConfirm={edit.save}
        />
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

/** Customer profile, metrics and order history, or a hint to pick one from the list. */
export function CustomerDetailPanel({
  phone,
  onClose,
  onCustomerUpdated,
}: Readonly<CustomerDetailPanelProps>) {
  if (phone === null) {
    return (
      <div className="w-full">
        <EmptyState icon={User} title={M.selectCustomerTitle} description={M.selectCustomerHint} />
      </div>
    );
  }

  return (
    <CustomerDetailContent
      key={phone}
      phone={phone}
      onClose={onClose}
      onCustomerUpdated={onCustomerUpdated}
    />
  );
}
