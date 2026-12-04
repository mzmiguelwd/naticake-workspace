import { useState } from 'react';
import {
  Banknote,
  CalendarDays,
  ClockAlert,
  CreditCard,
  DollarSign,
  Layers,
  Package,
  ShoppingBag,
  Store,
  Tag,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { FilterPills } from '../../../components/ui/FilterPills';
import type { SalesGroupBy, SalesReportData } from '../metrics.types';
import { formatCop } from '../metrics.utils';
import { MetricKpiCard } from './MetricKpiCard';
import { SalesSeriesChart } from './SalesSeriesChart';

interface SalesTabProps {
  data: SalesReportData;
  groupBy: SalesGroupBy;
  onGroupByChange: (value: SalesGroupBy) => void;
}

type ProductSortMode = 'units' | 'revenue';

const GROUP_OPTIONS = [
  { value: 'day' as const, label: 'Por día' },
  { value: 'week' as const, label: 'Por semana' },
  { value: 'month' as const, label: 'Por mes' },
];

const PRODUCT_SORT_OPTIONS = [
  { value: 'units' as const, label: 'Unidades' },
  { value: 'revenue' as const, label: 'Ingresos' },
];

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  BANK_TRANSFER: 'Transferencia',
  CARD: 'Tarjeta',
  UNSPECIFIED: 'No especificado',
};

export function SalesTab({ data, groupBy, onGroupByChange }: Readonly<SalesTabProps>) {
  const [productSort, setProductSort] = useState<ProductSortMode>('units');

  const {
    summary,
    series,
    topProducts,
    byCategory,
    byPaymentMethod,
    byCombo,
    byEvent,
    byDiscountReason = [],
    range,
  } = data;
  const isSingleDay = range.from === range.to;

  const totalRevenueNum = Number(summary.totalRevenue) || 0;
  const totalPaidNum = Number(summary.totalPaid) || 0;
  const pendingBalanceNum = Number(summary.pendingBalance) || 0;
  const deliveryFeesNum = Number(summary.deliveryFees) || 0;
  const totalDiscountNum = Number(summary.totalDiscount) || 0;

  const collectedPct =
    totalRevenueNum > 0 ? Math.min(100, Math.round((totalPaidNum / totalRevenueNum) * 100)) : 0;

  const sortedProducts = [...topProducts].sort((a, b) => {
    if (productSort === 'revenue') {
      return Number(b.grossAmount) - Number(a.grossAmount);
    }
    return b.unitsSold - a.unitsSold;
  });

  let maxProductValue = 1;
  if (sortedProducts.length > 0) {
    const topProduct = sortedProducts[0];
    maxProductValue =
      productSort === 'revenue' ? Number(topProduct.grossAmount) || 1 : topProduct.unitsSold || 1;
  }

  const totalCategoryAmount = byCategory.reduce((sum, cat) => sum + Number(cat.grossAmount), 0);

  let soldSubtitle = `Neto: ${formatCop(summary.netSales)}`;
  if (deliveryFeesNum > 0) {
    soldSubtitle = `Neto: ${formatCop(summary.netSales)} · Dom: ${formatCop(deliveryFeesNum)}`;
  }

  let ordersSubtitle = `Ticket prom: ${formatCop(summary.avgTicket)}`;
  if (summary.cancelledCount > 0) {
    ordersSubtitle = `${ordersSubtitle} · ${summary.cancelledCount} anul.`;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* KPIs principales */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricKpiCard
          label="Total vendido"
          value={formatCop(summary.totalRevenue)}
          subtitle={soldSubtitle}
          icon={DollarSign}
        />

        <MetricKpiCard
          label="Recaudado"
          value={formatCop(summary.totalPaid)}
          subtitle={`${collectedPct}% del total vendido`}
          icon={Banknote}
          tone="tertiary"
        />

        <MetricKpiCard
          label="Por cobrar"
          value={formatCop(summary.pendingBalance)}
          subtitle={
            totalDiscountNum > 0
              ? `Descuentos: ${formatCop(totalDiscountNum)}`
              : 'Saldo pendiente en pedidos'
          }
          icon={ClockAlert}
          tone={pendingBalanceNum > 0 ? 'primary' : 'default'}
        />

        <MetricKpiCard
          label="Pedidos"
          value={summary.ordersCount}
          subtitle={ordersSubtitle}
          icon={ShoppingBag}
        />
      </div>

      {/* Evolución de ventas (cuando hay más de 1 día) */}
      {!isSingleDay && (
        <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-on-surface">Evolución de ventas</h2>
              <p className="text-xs text-on-surface-variant">Ventas netas en hora de Colombia</p>
            </div>
            <FilterPills
              options={GROUP_OPTIONS}
              value={groupBy}
              onChange={onGroupByChange}
              ariaLabel="Agrupar ventas por periodo"
            />
          </div>
          <SalesSeriesChart series={series} groupBy={groupBy} />
        </section>
      )}

      {/* Productos vendidos + Combos vendidos */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-on-surface">
              <Package className="h-4 w-4 text-primary" aria-hidden="true" />
              Productos vendidos ({sortedProducts.length})
            </h2>
            {sortedProducts.length > 1 && (
              <FilterPills
                options={PRODUCT_SORT_OPTIONS}
                value={productSort}
                onChange={setProductSort}
                ariaLabel="Ordenar productos vendidos"
              />
            )}
          </div>

          {sortedProducts.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Sin productos vendidos en este rango.</p>
          ) : (
            <ul className="flex max-h-96 flex-col gap-3 overflow-y-auto pr-1">
              {sortedProducts.map((product) => {
                const currentVal =
                  productSort === 'revenue' ? Number(product.grossAmount) : product.unitsSold;
                const widthPct = Math.max(8, Math.round((currentVal / maxProductValue) * 100));
                return (
                  <li key={product.productId} className="flex flex-col gap-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate font-bold text-on-surface">
                        {product.productName}
                      </span>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-on-surface-variant">
                        {product.unitsSold} uds · {formatCop(product.grossAmount)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-variant/25">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-on-surface">
            <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
            Combos vendidos
          </h2>

          {byCombo.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Sin combos vendidos en este rango.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-variant/20 text-xs uppercase text-on-surface-variant">
                    <th className="pb-2 pr-2 font-bold">Combo</th>
                    <th className="pb-2 pl-3 text-right font-bold">Unidades</th>
                    <th className="pb-2 pl-3 text-right font-bold">Descuento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-variant/15 tabular-nums">
                  {byCombo.map((combo) => (
                    <tr key={combo.comboId ?? combo.comboName}>
                      <td className="py-2.5 pr-2 font-semibold text-on-surface">
                        {combo.comboName}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-3 text-right text-on-surface-variant">
                        {combo.unitsSold}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-3 text-right font-bold text-primary">
                        -{formatCop(combo.totalDiscount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Ventas por canal y eventos + Recaudo por método de pago */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-on-surface">
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
            Ventas por canal y eventos
          </h2>

          {byEvent.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Sin pedidos en este periodo.</p>
          ) : (
            <ul className="divide-y divide-surface-variant/15">
              {byEvent.map((row) => {
                const pending = Number(row.pendingBalance) || 0;
                const key = row.eventId ?? 'store';
                return (
                  <li key={key} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 text-sm font-bold text-on-surface">
                        {row.eventId ? (
                          <Link
                            to={`/events/${row.eventId}`}
                            className="inline-flex max-w-full items-center gap-1.5 text-primary hover:underline"
                          >
                            <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{row.eventName ?? 'Evento'}</span>
                          </Link>
                        ) : (
                          <span className="inline-flex items-center gap-1.5">
                            <Store
                              className="h-3.5 w-3.5 shrink-0 text-on-surface-variant"
                              aria-hidden="true"
                            />
                            <span>Tienda / Mostrador</span>
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full bg-surface-variant/20 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-on-surface-variant">
                        {row.ordersCount} {row.ordersCount === 1 ? 'pedido' : 'pedidos'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs tabular-nums">
                      <span className="text-on-surface-variant">
                        Vendido:{' '}
                        <strong className="font-bold text-on-surface">
                          {formatCop(row.totalRevenue)}
                        </strong>
                      </span>
                      <span
                        className={
                          pending > 0 ? 'font-semibold text-primary' : 'text-on-surface-variant'
                        }
                      >
                        Por cobrar: <strong>{formatCop(pending)}</strong>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-on-surface">
            <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" />
            Recaudo por método de pago
          </h2>

          {byPaymentMethod.length === 0 ? (
            <p className="text-sm text-on-surface-variant">
              Sin pagos confirmados en este periodo.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {byPaymentMethod.map((item) => {
                const amount = Number(item.totalAmount) || 0;
                const pct = totalPaidNum > 0 ? Math.round((amount / totalPaidNum) * 100) : 0;
                return (
                  <li key={item.method} className="flex flex-col gap-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-bold text-on-surface">
                        {PAYMENT_METHOD_LABELS[item.method] ?? item.method}
                      </span>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-on-surface-variant">
                        {item.paymentsCount} {item.paymentsCount === 1 ? 'pago' : 'pagos'} ·{' '}
                        <strong className="text-on-surface">{formatCop(amount)}</strong> ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-variant/25">
                      <div
                        className="h-full rounded-full bg-tertiary transition-all"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Ventas por categoría */}
      <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-on-surface">Ventas por categoría</h2>

        {byCategory.length === 0 ? (
          <p className="text-sm text-on-surface-variant">Sin categorías vendidas en este rango.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-surface-variant/20 text-xs uppercase text-on-surface-variant">
                  <th className="pb-2 pr-2 font-bold">Categoría</th>
                  <th className="pb-2 pl-3 text-right font-bold">Uds</th>
                  <th className="pb-2 pl-3 text-right font-bold">Bruto</th>
                  <th className="pb-2 pl-3 text-right font-bold">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-variant/15 tabular-nums">
                {byCategory.map((cat) => {
                  const share =
                    totalCategoryAmount > 0
                      ? Math.round((Number(cat.grossAmount) / totalCategoryAmount) * 100)
                      : 0;
                  return (
                    <tr key={cat.categoryId}>
                      <td className="py-2.5 pr-2 font-semibold text-on-surface">
                        {cat.categoryName}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-3 text-right text-on-surface-variant">
                        {cat.unitsSold}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-3 text-right font-bold text-on-surface">
                        {formatCop(cat.grossAmount)}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-3 text-right text-xs text-on-surface-variant">
                        {share}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Descuentos por motivo */}
      {byDiscountReason.length > 0 && (
        <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-on-surface">
            <Tag className="h-4 w-4 text-primary" aria-hidden="true" />
            Descuentos por motivo
          </h2>

          <ul className="divide-y divide-surface-variant/15">
            {byDiscountReason.map((row) => (
              <li
                key={row.reason}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-on-surface">{row.reason}</p>
                  <p className="text-xs tabular-nums text-on-surface-variant">
                    {row.ordersCount} {row.ordersCount === 1 ? 'pedido' : 'pedidos'}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-bold tabular-nums text-primary">
                  -{formatCop(row.totalDiscount)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
