import { request } from '../../lib/http';
import type {
  DateRange,
  PreparationTimesReportData,
  ReportResponse,
  RetentionReportData,
  SalesGroupBy,
  SalesReportData,
} from './metrics.types';

const REPORTS_PATH = '/reports';

export const metricsApi = {
  getSales: (range: DateRange, groupBy: SalesGroupBy) => {
    const params = new URLSearchParams({
      from: range.from,
      to: range.to,
      groupBy,
    });
    return request<ReportResponse<SalesReportData>>(`${REPORTS_PATH}/sales?${params.toString()}`);
  },

  getRetention: (range: DateRange) => {
    const params = new URLSearchParams({ from: range.from, to: range.to });
    return request<ReportResponse<RetentionReportData>>(
      `${REPORTS_PATH}/retention?${params.toString()}`,
    );
  },

  getPreparationTimes: (range: DateRange) => {
    const params = new URLSearchParams({ from: range.from, to: range.to });
    return request<ReportResponse<PreparationTimesReportData>>(
      `${REPORTS_PATH}/preparation-times?${params.toString()}`,
    );
  },
};
