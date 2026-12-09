import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  CheckCircle2,
  Clock,
  DollarSign,
  PackageCheck,
  Pencil,
  Phone,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { FilterPills } from '../../../components/ui/FilterPills';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { Pagination } from '../../../components/ui/Pagination';
import { EmptyState } from '../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../../components/ui/states/ListSkeleton';
import { toApiError } from '../../../hooks/useRequest';
import { toast } from '../../../lib/toast.store';
import { formatCurrency } from '../../../utils/currency';
import { can, useAuthStore } from '../../auth/auth.store';
import { OrderCard } from '../../orders/components/OrderCard';
import { OrderDetailPanel } from '../../orders/components/order-detail/OrderDetailPanel';
import { RecordPaymentDialog } from '../../orders/components/RecordPaymentDialog';
import { ordersApi } from '../../orders/orders.api';
import { useOrders } from '../../orders/orders.hooks';
import type {
  OrderListItem,
  OrderPaymentStatus,
  OrderStatus,
  PaymentEntry,
} from '../../orders/orders.types';
import { formatOrderNumber } from '../../orders/orders.utils';
import { customersApi } from '../customers.api';
import { CUSTOMERS_MESSAGES } from '../customers.constants';
import { useCustomerDetail } from '../customers.hooks';
import type { UpdateCustomerInput } from '../customers.types';
import { formatDate, formatDateTime, formatPhone } from '../customers.utils';
import { CustomerDetailSkeleton } from './CustomerDetailSkeleton';
import { EditCustomerDialog } from './EditCustomerDialog';
import { usePanelParam } from '../../../hooks/usePanelParam';
import { ORDER_PANEL_PARAM } from '../../orders/orders.constants';

type CustomerDetailPanelProps = {
  phone: string | null;
  onClose: () => void;
  onCustomerUpdated: (nextPhone: string) => void;
};
type MetricProps = {
  icon: typeof ShoppingBag;
  label: string;
  value: string;
  valueClassName?: string;
};
type CustomerOrderFilter = 'ALL' | 'TO_COLLECT' | 'TO_DELIVER' | 'PAID' | 'DELIVERED' | 'CANCELLED';

const ORDER_FILTER_OPTIONS: {
  value: CustomerOrderFilter;
  label: string;
  statuses?: OrderStatus[];
  paymentStatuses?: OrderPaymentStatus[];
}[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'TO_COLLECT', label: 'Por cobrar', paymentStatuses: ['UNPAID', 'PARTIALLY_PAID'] },
  { value: 'TO_DELIVER', label: 'Por entregar', statuses: ['PENDING', 'IN_PREPARATION', 'READY'] },
  { value: 'PAID', label: 'Pagados', paymentStatuses: ['PAID'] },
  { value: 'DELIVERED', label: 'Entregados', statuses: ['DELIVERED'] },
  { value: 'CANCELLED', label: 'Anulados', statuses: ['CANCELLED'] },
];

const EMPTY_ORDERS_MESSAGES: Record<CustomerOrderFilter, string> = {
  ALL: CUSTOMERS_MESSAGES.historyEmpty,
  TO_COLLECT: 'No hay pedidos pendientes por cobrar de este cliente.',
  TO_DELIVER: 'No hay pedidos pendientes por entregar de este cliente.',
  PAID: 'Aún no hay pedidos pagados al 100% de este cliente.',
  DELIVERED: 'Aún no hay pedidos entregados de este cliente.',
  CANCELLED: 'No hay pedidos anulados de este cliente.',
};

function Metric({ icon: Icon, label, value, valueClassName }: Readonly<MetricProps>) {
  return (
    <div className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 shadow-sm">
      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </p>
      <p
        className={`mt-1 truncate text-xl font-black tabular-nums ${
          valueClassName ?? 'text-on-surface'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function CustomerDetailContent({
  phone,
  onClose,
  onCustomerUpdated,
}: Readonly<{
  phone: string;
  onClose: () => void;
  onCustomerUpdated: (nextPhone: string) => void;
}>) {
  const auth = useAuthStore();
  const canViewFinancials = can(auth, 'orders:view_financials');
  const canConfirmPayments = can(auth, 'payments:confirm');
  const canDeliverOrders = can(auth, 'orders:deliver');
  const canEditCustomer = can(auth, 'customers:manage');

  const { data: customer, isLoading, error, retry: refreshCustomer } = useCustomerDetail(phone);

  const [orderFilter, setOrderFilter] = useState<CustomerOrderFilter>('ALL');
  const [orderToPay, setOrderToPay] = useState<OrderListItem | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [orderToDeliver, setOrderToDeliver] = useState<OrderListItem | null>(null);
  const [isDelivering, setIsDelivering] = useState(false);
  const [deliverError, setDeliverError] = useState<string | null>(null);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isUpdatingCustomer, setIsUpdatingCustomer] = useState(false);
  const [updateCustomerError, setUpdateCustomerError] = useState<string | null>(null);

  const [selectedOrderId, setSelectedOrderId] = usePanelParam(ORDER_PANEL_PARAM);

  const {
    data: ordersData,
    isLoading: ordersLoading,
    error: ordersError,
    updateFilters,
    refresh: refreshOrders,
  } = useOrders({ customerPhone: phone, page: 1 });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleOrderFilterChange = (next: CustomerOrderFilter) => {
    setOrderFilter(next);
    const option = ORDER_FILTER_OPTIONS.find((item) => item.value === next);
    updateFilters({
      status: option?.statuses,
      paymentStatus: option?.paymentStatuses,
      page: 1,
    });
  };

  const refreshAll = async () => {
    refreshCustomer();
    await refreshOrders();
  };

  const handleUpdateCustomer = async (input: UpdateCustomerInput) => {
    setIsUpdatingCustomer(true);
    setUpdateCustomerError(null);

    try {
      const updated = await customersApi.update(phone, input);
      toast.success('Cliente actualizado correctamente.');
      setIsEditOpen(false);
      onCustomerUpdated(updated.phone);

      if (updated.phone === phone) {
        refreshCustomer();
      }
    } catch (err) {
      setUpdateCustomerError(toApiError(err, 'No fue posible actualizar el cliente.').message);
    } finally {
      setIsUpdatingCustomer(false);
    }
  };

  const handleConfirmPayment = async (payments: PaymentEntry[]) => {
    if (!orderToPay) return;
    setIsPaying(true);
    setPaymentError(null);

    try {
      await ordersApi.recordPayments(orderToPay.id, { payments });
      toast.success('Pago registrado correctamente.');
      setOrderToPay(null);
      await refreshAll();
    } catch (err) {
      setPaymentError(toApiError(err, 'No fue posible registrar el pago.').message);
    } finally {
      setIsPaying(false);
    }
  };

  const handleConfirmDeliver = async () => {
    if (!orderToDeliver) return;
    setIsDelivering(true);
    setDeliverError(null);

    try {
      await ordersApi.deliver(orderToDeliver.id);
      toast.success(`Pedido ${formatOrderNumber(orderToDeliver)} marcado como entregado.`);
      setOrderToDeliver(null);
      await refreshAll();
    } catch (err) {
      setDeliverError(toApiError(err, 'No se pudo marcar el pedido como entregado.').message);
    } finally {
      setIsDelivering(false);
    }
  };

  if (isLoading) return <CustomerDetailSkeleton />;
  if (error) return <ErrorState message={error.message} onRetry={refreshCustomer} />;
  if (!customer) return null;

  const orders = ordersData?.data ?? [];
  const pagination = ordersData?.pagination;
  const totalOrdersCount = pagination?.total ?? orders.length;
  const countNoun = orderFilter === 'ALL' ? 'pedido' : 'resultado';
  const pluralSuffix = totalOrdersCount === 1 ? '' : 's';
  const ordersCountLabel = `${totalOrdersCount} ${countNoun}${pluralSuffix}`;

  const hasFinancials = customer.totalSpent !== undefined;
  const pendingBalance = customer.pendingBalance ?? 0;

  return (
    <div className="flex w-full flex-col gap-5" data-testid="customer-detail-panel">
      <button
        type="button"
        onClick={onClose}
        className="inline-flex w-fit items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-variant/20 hover:text-on-surface active:scale-95 lg:hidden"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Volver a clientes</span>
      </button>

      {/* Perfil del cliente */}
      <div className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-surface-variant/25 bg-surface-container-low text-on-surface-variant sm:h-14 sm:w-14">
              <User className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="wrap-break-word font-display text-lg font-bold leading-tight text-on-surface">
                {customer.name ?? CUSTOMERS_MESSAGES.noName}
              </h2>

              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium tabular-nums text-on-surface-variant">
                <Phone className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                <span>{formatPhone(customer.phone)}</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {canEditCustomer && (
              <Button
                size="sm"
                variant="secondary"
                icon={Pencil}
                onClick={() => {
                  setUpdateCustomerError(null);
                  setIsEditOpen(true);
                }}
              >
                Editar
              </Button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="hidden rounded-full p-2 text-on-surface-variant/60 transition-colors hover:bg-surface-variant/20 hover:text-on-surface active:scale-95 lg:inline-flex"
              aria-label={CUSTOMERS_MESSAGES.closeDetail}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 border-t border-surface-variant/20 pt-3.5 text-xs text-on-surface-variant">
          <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-5">
            <span>
              <strong className="font-semibold text-on-surface">
                {CUSTOMERS_MESSAGES.firstOrder}:
              </strong>{' '}
              {formatDate(customer.firstOrderAt)}
            </span>
            <span>
              <strong className="font-semibold text-on-surface">
                {CUSTOMERS_MESSAGES.lastOrder}:
              </strong>{' '}
              {formatDate(customer.lastOrderAt)}
            </span>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className={`grid gap-3 ${hasFinancials ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'}`}>
        {hasFinancials && (
          <>
            <Metric
              icon={DollarSign}
              label="Total pagado"
              value={formatCurrency(customer.totalSpent ?? 0)}
            />
            <Metric
              icon={Clock}
              label="Por cobrar"
              value={formatCurrency(pendingBalance)}
              valueClassName={pendingBalance > 0 ? 'text-primary' : 'text-on-surface-variant'}
            />
          </>
        )}
        <Metric icon={CheckCircle2} label="Pagados" value={String(customer.totalOrders)} />
        <Metric icon={PackageCheck} label="Entregados" value={String(customer.deliveredOrders)} />
      </div>

      {/* Historial de pedidos */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-base font-bold text-on-surface">{CUSTOMERS_MESSAGES.historyTitle}</h3>

          <FilterPills
            options={ORDER_FILTER_OPTIONS}
            value={orderFilter}
            onChange={handleOrderFilterChange}
            ariaLabel="Filtrar pedidos del cliente"
          />
        </div>

        {!ordersLoading && !ordersError && (
          <p className="text-xs font-semibold tabular-nums text-on-surface-variant">
            {ordersCountLabel}
          </p>
        )}

        {ordersLoading && <ListSkeleton variant="card" rows={3} label="Cargando pedidos" />}

        {!ordersLoading && ordersError && (
          <InlineAlert message={ordersError.message} onRetry={() => void refreshOrders()} />
        )}

        {!ordersLoading && !ordersError && orders.length === 0 && (
          <EmptyState
            icon={ShoppingBag}
            title={EMPTY_ORDERS_MESSAGES[orderFilter]}
            description={
              orderFilter === 'ALL'
                ? 'Cuando registres pedidos asociados a este cliente, aparecerán aquí.'
                : 'Prueba cambiando el filtro para ver el resto de pedidos del cliente.'
            }
            action={
              orderFilter !== 'ALL' && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleOrderFilterChange('ALL')}
                >
                  Ver todos
                </Button>
              )
            }
          />
        )}

        {!ordersLoading && !ordersError && orders.length > 0 && (
          <div className="space-y-3">
            {orders.map((order) => {
              const paidAmount = order.paidAmount ?? 0;
              const balance = Math.max(
                0,
                Math.round(((order.total ?? 0) - paidAmount) * 100) / 100,
              );
              const canPay =
                canConfirmPayments &&
                canViewFinancials &&
                order.status !== 'CANCELLED' &&
                order.paymentStatus !== 'PAID' &&
                balance > 0;
              const canDeliver =
                canDeliverOrders && order.status !== 'DELIVERED' && order.status !== 'CANCELLED';

              return (
                <OrderCard
                  key={order.id}
                  order={order}
                  onClick={setSelectedOrderId}
                  showFinancials={canViewFinancials}
                  hideCustomer
                  timestampLabel={formatDateTime(order.createdAt)}
                  actions={
                    canPay || canDeliver ? (
                      <>
                        {canDeliver && (
                          <Button
                            size="sm"
                            variant="soft"
                            icon={PackageCheck}
                            onClick={() => {
                              setDeliverError(null);
                              setOrderToDeliver(order);
                            }}
                          >
                            Entregar
                          </Button>
                        )}
                        {canPay && (
                          <Button
                            size="sm"
                            variant="primary"
                            icon={Banknote}
                            onClick={() => {
                              setPaymentError(null);
                              setOrderToPay(order);
                            }}
                          >
                            Cobrar
                          </Button>
                        )}
                      </>
                    ) : undefined
                  }
                />
              );
            })}
          </div>
        )}

        {pagination && (
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onChange={(page) => updateFilters({ page })}
          />
        )}
      </div>

      {isEditOpen && (
        <EditCustomerDialog
          currentName={customer.name}
          currentPhone={customer.phone}
          isSubmitting={isUpdatingCustomer}
          error={updateCustomerError}
          onClose={() => {
            if (!isUpdatingCustomer) {
              setIsEditOpen(false);
              setUpdateCustomerError(null);
            }
          }}
          onConfirm={(input) => void handleUpdateCustomer(input)}
        />
      )}

      {orderToPay && (
        <RecordPaymentDialog
          orderNumber={orderToPay.orderNumber}
          customerLabel={customer.name ?? CUSTOMERS_MESSAGES.noName}
          customerPhone={customer.phone}
          total={orderToPay.total ?? 0}
          paidAmount={orderToPay.paidAmount ?? 0}
          isSubmitting={isPaying}
          error={paymentError}
          onClose={() => {
            if (!isPaying) {
              setOrderToPay(null);
              setPaymentError(null);
            }
          }}
          onConfirm={(payments) => void handleConfirmPayment(payments)}
        />
      )}

      {orderToDeliver && (
        <ConfirmDialog
          title="Confirmar entrega"
          description={
            <>
              ¿Confirmas que el pedido{' '}
              <strong className="font-bold text-on-surface">
                {formatOrderNumber(orderToDeliver)}
              </strong>{' '}
              de{' '}
              <strong className="font-bold text-on-surface">
                {customer.name ?? CUSTOMERS_MESSAGES.noName}
              </strong>{' '}
              ya fue entregado?
            </>
          }
          confirmLabel="Marcar como entregado"
          variant="primary"
          isConfirming={isDelivering}
          error={deliverError}
          onConfirm={() => void handleConfirmDeliver()}
          onClose={() => {
            if (!isDelivering) {
              setOrderToDeliver(null);
              setDeliverError(null);
            }
          }}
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

export function CustomerDetailPanel({
  phone,
  onClose,
  onCustomerUpdated,
}: Readonly<CustomerDetailPanelProps>) {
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

  return (
    <CustomerDetailContent
      key={phone}
      phone={phone}
      onClose={onClose}
      onCustomerUpdated={onCustomerUpdated}
    />
  );
}
