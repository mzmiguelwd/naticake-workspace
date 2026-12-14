import { Package } from 'lucide-react';
import { useState } from 'react';

import { FilterPills } from '../../../../components/ui/FilterPills';
import {
  METRICS_MESSAGES,
  MIN_PRODUCT_BAR_PCT,
  PRODUCT_SORT_OPTIONS,
  type ProductSortMode,
} from '../../metrics.constants';
import type { TopProductMetric } from '../../metrics.types';
import { formatCop, percentOf, productBarValue, sortProducts } from '../../metrics.utils';
import { MetricBar, MetricSection } from './MetricSection';

const M = METRICS_MESSAGES.products;

/** Products sold, sortable by units or revenue, with a bar against the best seller. */
export function ProductsSoldCard({ products }: Readonly<{ products: TopProductMetric[] }>) {
  const [sort, setSort] = useState<ProductSortMode>('units');
  const sorted = sortProducts(products, sort);
  const top = sorted[0] ? productBarValue(sorted[0], sort) || 1 : 1;

  return (
    <MetricSection
      title={M.title(sorted.length)}
      icon={Package}
      isEmpty={sorted.length === 0}
      empty={M.empty}
      actions={
        sorted.length > 1 && (
          <FilterPills
            options={PRODUCT_SORT_OPTIONS}
            value={sort}
            onChange={setSort}
            ariaLabel={M.sortLabel}
          />
        )
      }
    >
      <ul className="flex max-h-96 flex-col gap-3 overflow-y-auto pr-1">
        {sorted.map((product) => (
          <li key={product.productId} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="truncate font-bold text-on-surface">{product.productName}</span>
              {/* The value being sorted by leads, in bold; the other one follows. */}
              <span className="flex shrink-0 items-baseline gap-2 text-xs tabular-nums text-on-surface-variant">
                <span className={sort === 'units' ? 'text-sm font-bold text-on-surface' : ''}>
                  {M.units(product.unitsSold)}
                </span>
                <span className={sort === 'revenue' ? 'text-sm font-bold text-on-surface' : ''}>
                  {formatCop(product.grossAmount)}
                </span>
              </span>
            </div>
            <MetricBar
              pct={Math.max(MIN_PRODUCT_BAR_PCT, percentOf(productBarValue(product, sort), top))}
              tone="primary"
            />
          </li>
        ))}
      </ul>
    </MetricSection>
  );
}
