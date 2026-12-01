import { DollarSign, Package, Receipt, ShoppingBag, Truck } from 'lucide-react';

import { FilterPills } from '../../../components/ui/FilterPills';
import type { SalesGroupBy, SalesReportData } from '../metrics.types';
import { formatCop } from '../metrics.utils';
import { SalesSeriesChart } from './SalesSeriesChart';

interface SalesTabProps {
  data: SalesReportData;
  groupBy: SalesGroupBy;
  onGroupByChange: (value: SalesGroupBy) => void;
}

const GROUP_OPTIONS = [
  { value: 'day' as const, label: 'Por día' },
  { value: 'week' as const, label: 'Por semana' },
  { value: 'month' as const, label: 'Por mes' },
];

export function SalesTab({ data, groupBy, onGroupByChange }: Readonly<SalesTabProps>) {
  const { summary, series, topProducts, byCategory, range } = data;
  const maxUnits = topProducts[0]?.unitsSold ?? 1;
  const isSingleDay = range.from === range.to;

  return (
    <div className="flex flex-col gap-6">
      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Ventas netas</span>
            <DollarSign className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-on-surface">
            {formatCop(summary.netSales)}
          </p>
          <p className="mt-1 text-xs tabular-nums text-on-surface-variant">
            Subtotal: {formatCop(summary.grossSubtotal)}
          </p>
        </div>

        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Domicilios</span>
            <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-on-surface">
            {formatCop(summary.deliveryFees)}
          </p>
          <p className="mt-1 text-xs tabular-nums text-on-surface-variant">
            Total en caja: {formatCop(summary.totalRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Pedidos</span>
            <ShoppingBag className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-on-surface">
            {summary.ordersCount}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">Excluye cancelados</p>
        </div>

        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Ticket promedio</span>
            <Receipt className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-on-surface">
            {formatCop(summary.avgTicket)}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">Venta promedio sin domicilios</p>
        </div>
      </div>

      {/* Sales evolution chart (hidden on single-day view so breakdown sits right under KPIs) */}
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

      {/* Top products + Sales by category */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-on-surface">
            <Package className="h-4 w-4 text-primary" aria-hidden="true" />
            Productos más vendidos
          </h2>

          {topProducts.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Sin productos vendidos en este rango.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {topProducts.map((product) => {
                const widthPct = Math.max(8, Math.round((product.unitsSold / maxUnits) * 100));
                return (
                  <li key={product.productId} className="flex flex-col gap-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate font-bold text-on-surface">
                        {product.productName}
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-on-surface-variant">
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
          <h2 className="mb-4 text-base font-bold text-on-surface">Ventas por categoría</h2>

          {byCategory.length === 0 ? (
            <p className="text-sm text-on-surface-variant">
              Sin categorías vendidas en este rango.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-variant/20 text-xs uppercase text-on-surface-variant">
                    <th className="pb-2 font-bold">Categoría</th>
                    <th className="pb-2 text-right font-bold">Unidades</th>
                    <th className="pb-2 text-right font-bold">Bruto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-variant/15">
                  {byCategory.map((cat) => (
                    <tr key={cat.categoryId}>
                      <td className="py-2.5 font-semibold text-on-surface">{cat.categoryName}</td>
                      <td className="py-2.5 text-right text-on-surface-variant">{cat.unitsSold}</td>
                      <td className="py-2.5 text-right font-bold text-on-surface">
                        {formatCop(cat.grossAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
