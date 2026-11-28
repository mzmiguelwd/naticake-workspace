import { Repeat, UserCheck, UserPlus, Users } from 'lucide-react';

import type { RetentionReportData } from '../metrics.types';
import { formatCop, formatShortDate } from '../metrics.utils';

interface RetentionTabProps {
  data: RetentionReportData;
}

export function RetentionTab({ data }: Readonly<RetentionTabProps>) {
  const { summary, topCustomers } = data;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Clientes activos</span>
            <Users className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-on-surface">{summary.totalCustomers}</p>
          <p className="mt-1 text-xs text-on-surface-variant">Con al menos 1 pedido</p>
        </div>

        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Clientes nuevos</span>
            <UserPlus className="h-4 w-4 text-tertiary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-on-surface">{summary.newCustomers}</p>
          <p className="mt-1 text-xs text-on-surface-variant">Primera compra en el periodo</p>
        </div>

        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Recurrentes</span>
            <UserCheck className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-on-surface">{summary.returningCustomers}</p>
          <p className="mt-1 text-xs text-on-surface-variant">Ya habían comprado antes</p>
        </div>

        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Tasa de retención</span>
            <Repeat className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-on-surface">{summary.retentionRate}%</p>
          <p className="mt-1 text-xs text-on-surface-variant">Recurrentes / activos</p>
        </div>
      </div>

      <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-on-surface">Mejores clientes del periodo</h2>

        {topCustomers.length === 0 ? (
          <p className="text-sm text-on-surface-variant">
            No hay pedidos asociados a clientes en este rango.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-surface-variant/20 text-xs uppercase text-on-surface-variant">
                  <th className="pb-2 font-bold">Cliente</th>
                  <th className="pb-2 font-bold">Teléfono</th>
                  <th className="pb-2 text-right font-bold">Pedidos</th>
                  <th className="pb-2 text-right font-bold">Total</th>
                  <th className="pb-2 text-right font-bold">Último pedido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-variant/15">
                {topCustomers.map((customer) => (
                  <tr key={customer.phone}>
                    <td className="py-2.5 font-semibold text-on-surface">
                      {customer.name ?? 'Sin nombre'}
                    </td>
                    <td className="py-2.5 font-mono text-xs text-on-surface-variant">
                      {customer.phone}
                    </td>
                    <td className="py-2.5 text-right text-on-surface-variant">
                      {customer.ordersCount}
                    </td>
                    <td className="py-2.5 text-right font-bold text-on-surface">
                      {formatCop(customer.totalSpent)}
                    </td>
                    <td className="py-2.5 text-right text-xs text-on-surface-variant">
                      {formatShortDate(customer.lastOrderAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
