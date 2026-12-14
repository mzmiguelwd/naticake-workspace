import { FilterPills } from '../../../components/ui/FilterPills';
import { GROUP_OPTIONS, METRICS_MESSAGES } from '../metrics.constants';
import type { SalesGroupBy, SalesReportData } from '../metrics.types';
import { CategorySalesCard } from './sales/CategorySalesCard';
import { ChannelsCard } from './sales/ChannelsCard';
import { CombosSoldCard } from './sales/CombosSoldCard';
import { DiscountReasonsCard } from './sales/DiscountReasonsCard';
import { MetricSection } from './sales/MetricSection';
import { PaymentMethodsCard } from './sales/PaymentMethodsCard';
import { ProductsSoldCard } from './sales/ProductsSoldCard';
import { SalesKpis } from './sales/SalesKpis';
import { SalesSeriesChart } from './SalesSeriesChart';

const M = METRICS_MESSAGES.series;

interface SalesTabProps {
  data: SalesReportData;
  groupBy: SalesGroupBy;
  onGroupByChange: (value: SalesGroupBy) => void;
}

/** The sales report of the period: KPIs, the trend (beyond one day) and the breakdowns. */
export function SalesTab({ data, groupBy, onGroupByChange }: Readonly<SalesTabProps>) {
  const { summary, range } = data;

  return (
    <div className="flex flex-col gap-6">
      <SalesKpis summary={summary} />

      {range.from !== range.to && (
        <MetricSection
          title={M.title}
          subtitle={M.hint}
          actions={
            <FilterPills
              options={GROUP_OPTIONS}
              value={groupBy}
              onChange={onGroupByChange}
              ariaLabel={M.groupLabel}
            />
          }
        >
          <SalesSeriesChart series={data.series} groupBy={groupBy} range={range} />
        </MetricSection>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <ProductsSoldCard products={data.topProducts} />
        <CombosSoldCard combos={data.byCombo} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChannelsCard rows={data.byChannel} />
        <PaymentMethodsCard
          methods={data.byPaymentMethod}
          totalPaid={Number(summary.totalPaid) || 0}
        />
      </div>

      <CategorySalesCard categories={data.byCategory} />
      <DiscountReasonsCard rows={data.byDiscountReason ?? []} />
    </div>
  );
}
