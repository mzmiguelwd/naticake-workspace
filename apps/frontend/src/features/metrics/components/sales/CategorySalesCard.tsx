import { METRICS_MESSAGES } from '../../metrics.constants';
import type { CategorySalesMetric } from '../../metrics.types';
import { formatCop, percentOf } from '../../metrics.utils';
import { MetricSection } from './MetricSection';

const M = METRICS_MESSAGES.categories;
const NUM = 'whitespace-nowrap py-2.5 pl-3 text-right';

/** Units, gross sales and share of each category. */
export function CategorySalesCard({ categories }: Readonly<{ categories: CategorySalesMetric[] }>) {
  const total = categories.reduce((sum, cat) => sum + Number(cat.grossAmount), 0);

  return (
    <MetricSection title={M.title} isEmpty={categories.length === 0} empty={M.empty}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-surface-variant/20 text-xs uppercase text-on-surface-variant">
              <th className="pb-2 pr-2 font-bold">{M.category}</th>
              <th className="pb-2 pl-3 text-right font-bold">{M.units}</th>
              <th className="pb-2 pl-3 text-right font-bold">{M.gross}</th>
              <th className="pb-2 pl-3 text-right font-bold">{M.share}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-variant/15 tabular-nums">
            {categories.map((cat) => (
              <tr key={cat.categoryId}>
                <td className="py-2.5 pr-2 font-semibold text-on-surface">{cat.categoryName}</td>
                <td className={`${NUM} text-on-surface-variant`}>{cat.unitsSold}</td>
                <td className={`${NUM} font-bold text-on-surface`}>{formatCop(cat.grossAmount)}</td>
                <td className={`${NUM} text-xs text-on-surface-variant`}>
                  {percentOf(Number(cat.grossAmount), total)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </MetricSection>
  );
}
