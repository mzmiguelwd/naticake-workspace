import { Layers } from 'lucide-react';

import { METRICS_MESSAGES } from '../../metrics.constants';
import type { ComboSalesMetric } from '../../metrics.types';
import { formatCop } from '../../metrics.utils';
import { MetricSection } from './MetricSection';

const M = METRICS_MESSAGES.combos;
const HEAD = 'border-b border-surface-variant/20 text-xs uppercase text-on-surface-variant';
const NUM = 'whitespace-nowrap py-2.5 pl-3 text-right';

/** Combos sold and the discount each one gave. */
export function CombosSoldCard({ combos }: Readonly<{ combos: ComboSalesMetric[] }>) {
  return (
    <MetricSection title={M.title} icon={Layers} isEmpty={combos.length === 0} empty={M.empty}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className={HEAD}>
              <th className="pb-2 pr-2 font-bold">{M.combo}</th>
              <th className="pb-2 pl-3 text-right font-bold">{M.units}</th>
              <th className="pb-2 pl-3 text-right font-bold">{M.discount}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-variant/15 tabular-nums">
            {combos.map((combo) => (
              <tr key={combo.comboId ?? combo.comboName}>
                <td className="py-2.5 pr-2 font-semibold text-on-surface">{combo.comboName}</td>
                <td className={`${NUM} text-on-surface-variant`}>{combo.unitsSold}</td>
                <td className={`${NUM} font-bold text-primary`}>
                  -{formatCop(combo.totalDiscount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </MetricSection>
  );
}
