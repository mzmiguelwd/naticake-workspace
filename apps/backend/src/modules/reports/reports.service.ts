import { maskPhone } from '../../shared/logger/mask.js';
import { reportsRepository } from './reports.repository.js';
import type { DateRangeQuery, SalesReportQuery } from './reports.schemas.js';

function toBogotaBounds(from: string, to: string): { fromDate: Date; toDate: Date } {
  return {
    fromDate: new Date(`${from}T00:00:00.000-05:00`),
    toDate: new Date(`${to}T23:59:59.999-05:00`),
  };
}

export const reportsService = {
  async getSalesReport(isTest: boolean, query: SalesReportQuery) {
    const { fromDate, toDate } = toBogotaBounds(query.from, query.to);

    const [
      summary,
      series,
      topProducts,
      byCategory,
      byPaymentMethod,
      byCombo,
      byChannel,
      byDiscountReason,
    ] = await Promise.all([
      reportsRepository.getSalesSummary(isTest, fromDate, toDate),
      reportsRepository.getSalesSeries(isTest, fromDate, toDate, query.groupBy),
      reportsRepository.getTopProducts(isTest, fromDate, toDate),
      reportsRepository.getSalesByCategory(isTest, fromDate, toDate),
      reportsRepository.getSalesByPaymentMethod(isTest, fromDate, toDate),
      reportsRepository.getSalesByCombo(isTest, fromDate, toDate),
      reportsRepository.getSalesByChannel(isTest, fromDate, toDate),
      reportsRepository.getSalesByDiscountReason(isTest, fromDate, toDate),
    ]);

    return {
      range: { from: query.from, to: query.to, groupBy: query.groupBy },
      summary,
      series,
      topProducts,
      byCategory,
      byPaymentMethod,
      byCombo,
      byChannel,
      byDiscountReason,
    };
  },

  async getRetentionReport(isTest: boolean, query: DateRangeQuery, canViewCustomers: boolean) {
    const { fromDate, toDate } = toBogotaBounds(query.from, query.to);

    const [summary, topCustomers] = await Promise.all([
      reportsRepository.getRetentionSummary(isTest, fromDate, toDate),
      reportsRepository.getTopCustomers(isTest, fromDate, toDate),
    ]);

    const retentionRate =
      summary.totalCustomers > 0
        ? Math.round((summary.returningCustomers / summary.totalCustomers) * 1000) / 10
        : 0;

    return {
      range: { from: query.from, to: query.to },
      summary: { ...summary, retentionRate },
      topCustomers: topCustomers.map((customer) => ({
        ...customer,
        phone: canViewCustomers ? customer.phone : maskPhone(customer.phone),
        lastOrderAt: customer.lastOrderAt.toISOString(),
      })),
    };
  },

  async getPreparationTimesReport(isTest: boolean, query: DateRangeQuery) {
    const { fromDate, toDate } = toBogotaBounds(query.from, query.to);
    const stats = await reportsRepository.getPreparationTimes(isTest, fromDate, toDate);

    const onTimeRate =
      stats.sampleSize > 0
        ? Math.round((stats.withinEstimateCount / stats.sampleSize) * 1000) / 10
        : null;

    return {
      range: { from: query.from, to: query.to },
      ...stats,
      onTimeRate,
    };
  },
};
