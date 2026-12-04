import { prisma } from '../../shared/db/prisma.js';
import {
  getPreparationTimesRaw,
  getRetentionSummaryRaw,
  getSalesByCategoryRaw,
  getSalesByComboRaw,
  getSalesByDiscountReasonRaw,
  getSalesByEventRaw,
  getSalesByPaymentMethodRaw,
  getSalesSeriesRaw,
  getSalesSummaryRaw,
  getTopCustomersRaw,
  getTopProductsRaw,
} from '../../shared/db/raw/reports.queries.js';

export const reportsRepository = {
  getSalesSummary: (isTest: boolean, from: Date, to: Date) =>
    getSalesSummaryRaw(prisma, isTest, from, to),

  getSalesSeries: (isTest: boolean, from: Date, to: Date, groupBy: 'day' | 'week' | 'month') =>
    getSalesSeriesRaw(prisma, isTest, from, to, groupBy),

  getTopProducts: (isTest: boolean, from: Date, to: Date, limit = 100) =>
    getTopProductsRaw(prisma, isTest, from, to, limit),

  getSalesByCategory: (isTest: boolean, from: Date, to: Date) =>
    getSalesByCategoryRaw(prisma, isTest, from, to),

  getSalesByPaymentMethod: (isTest: boolean, from: Date, to: Date) =>
    getSalesByPaymentMethodRaw(prisma, isTest, from, to),

  getSalesByCombo: (isTest: boolean, from: Date, to: Date) =>
    getSalesByComboRaw(prisma, isTest, from, to),

  getSalesByEvent: (isTest: boolean, from: Date, to: Date) =>
    getSalesByEventRaw(prisma, isTest, from, to),

  getRetentionSummary: (isTest: boolean, from: Date, to: Date) =>
    getRetentionSummaryRaw(prisma, isTest, from, to),

  getTopCustomers: (isTest: boolean, from: Date, to: Date, limit = 10) =>
    getTopCustomersRaw(prisma, isTest, from, to, limit),

  getPreparationTimes: (isTest: boolean, from: Date, to: Date) =>
    getPreparationTimesRaw(prisma, isTest, from, to),

  getSalesByDiscountReason: (isTest: boolean, from: Date, to: Date) =>
    getSalesByDiscountReasonRaw(prisma, isTest, from, to),
};
