import { CheckCircle2, Clock, Flame, Gauge } from 'lucide-react';

import type { PreparationTimesReportData } from '../metrics.types';
import { formatMinutes } from '../metrics.utils';

interface PrepTimesTabProps {
  data: PreparationTimesReportData;
}

export function PrepTimesTab({ data }: Readonly<PrepTimesTabProps>) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Pedidos medidos</span>
            <Flame className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-on-surface">{data.sampleSize}</p>
          <p className="mt-1 text-xs text-on-surface-variant">Con inicio y fin en cocina</p>
        </div>

        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Promedio</span>
            <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-on-surface">
            {formatMinutes(data.avgMinutes)}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">Desde inicio hasta listo</p>
        </div>

        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Cumplimiento</span>
            <CheckCircle2 className="h-4 w-4 text-tertiary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-on-surface">
            {data.onTimeRate === null ? '—' : `${data.onTimeRate}%`}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">
            {data.withinEstimateCount} dentro del tiempo estimado
          </p>
        </div>

        <div className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            <span>Mediana (P50)</span>
            <Gauge className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-on-surface">
            {formatMinutes(data.p50Minutes)}
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">50% de pedidos por debajo</p>
        </div>
      </div>

      <section className="rounded-2xl border border-surface-variant/20 bg-surface-container-lowest p-5 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-on-surface">Percentiles de preparación</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-surface-variant/20 bg-surface-variant/15 p-4">
            <p className="text-xs font-bold uppercase text-on-surface-variant">P50 (Típico)</p>
            <p className="mt-1 text-xl font-bold text-on-surface">
              {formatMinutes(data.p50Minutes)}
            </p>
          </div>
          <div className="rounded-xl border border-surface-variant/20 bg-surface-variant/15 p-4">
            <p className="text-xs font-bold uppercase text-on-surface-variant">P90 (Picos)</p>
            <p className="mt-1 text-xl font-bold text-on-surface">
              {formatMinutes(data.p90Minutes)}
            </p>
          </div>
          <div className="rounded-xl border border-surface-variant/20 bg-surface-variant/15 p-4">
            <p className="text-xs font-bold uppercase text-on-surface-variant">P95 (Extremos)</p>
            <p className="mt-1 text-xl font-bold text-on-surface">
              {formatMinutes(data.p95Minutes)}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
