import { afterEach, describe, expect, it, vi } from 'vitest';

import { reportsRepository } from '../reports.repository.js';
import { reportsService } from '../reports.service.js';

describe('reports.service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('assembles sales report with Bogota timezone bounds and DataScope', async () => {
    const summarySpy = vi.spyOn(reportsRepository, 'getSalesSummary').mockResolvedValue({
      ordersCount: 12,
      cancelledCount: 0,
      grossSubtotal: '240000',
      totalDiscount: '5000',
      netSales: '235000',
      deliveryFees: '15000',
      totalRevenue: '250000',
      totalPaid: '250000',
      pendingBalance: '0',
      avgTicket: '20833.33',
    });
    vi.spyOn(reportsRepository, 'getSalesSeries').mockResolvedValue([
      {
        bucket: '2026-11-28',
        ordersCount: 12,
        netSales: '235000',
        deliveryFees: '15000',
        totalRevenue: '250000',
      },
    ]);
    vi.spyOn(reportsRepository, 'getTopProducts').mockResolvedValue([
      {
        productId: 'p-1',
        productName: 'Galleta Choco Chips',
        categoryName: 'Galletas',
        unitsSold: 20,
        grossAmount: '220000',
      },
    ]);
    vi.spyOn(reportsRepository, 'getSalesByCategory').mockResolvedValue([
      { categoryId: 1, categoryName: 'Galletas', unitsSold: 20, grossAmount: '220000' },
    ]);
    vi.spyOn(reportsRepository, 'getSalesByPaymentMethod').mockResolvedValue([]);
    vi.spyOn(reportsRepository, 'getSalesByCombo').mockResolvedValue([]);
    const channelRows = [
      {
        source: 'POS' as const,
        eventId: null,
        eventName: null,
        ordersCount: 8,
        totalRevenue: '160000',
        totalPaid: '160000',
        pendingBalance: '0',
      },
      {
        source: 'WHATSAPP' as const,
        eventId: null,
        eventName: null,
        ordersCount: 4,
        totalRevenue: '90000',
        totalPaid: '90000',
        pendingBalance: '0',
      },
    ];
    const channelSpy = vi
      .spyOn(reportsRepository, 'getSalesByChannel')
      .mockResolvedValue(channelRows);
    vi.spyOn(reportsRepository, 'getSalesByDiscountReason').mockResolvedValue([]);

    const result = await reportsService.getSalesReport(false, {
      from: '2026-11-01',
      to: '2026-11-28',
      groupBy: 'day',
    });

    expect(summarySpy).toHaveBeenCalledWith(
      false,
      new Date('2026-11-01T00:00:00.000-05:00'),
      new Date('2026-11-28T23:59:59.999-05:00'),
    );
    expect(result.range).toEqual({ from: '2026-11-01', to: '2026-11-28', groupBy: 'day' });
    expect(result.summary.ordersCount).toBe(12);
    expect(result.topProducts).toHaveLength(1);
    expect(result.byCategory).toHaveLength(1);
    expect(result.byPaymentMethod).toEqual([]);
    expect(result.byDiscountReason).toEqual([]);
    // WhatsApp and counter sales stay in separate rows, scoped like every other block.
    expect(channelSpy).toHaveBeenCalledWith(
      false,
      new Date('2026-11-01T00:00:00.000-05:00'),
      new Date('2026-11-28T23:59:59.999-05:00'),
    );
    expect(result.byChannel).toEqual(channelRows);
  });

  it('masks customer phones when caller lacks customers:view permission', async () => {
    vi.spyOn(reportsRepository, 'getRetentionSummary').mockResolvedValue({
      totalCustomers: 4,
      newCustomers: 3,
      returningCustomers: 1,
    });
    vi.spyOn(reportsRepository, 'getTopCustomers').mockResolvedValue([
      {
        phone: '573001234567',
        name: 'Laura Gómez',
        ordersCount: 5,
        totalSpent: '125000',
        lastOrderAt: new Date('2026-11-27T18:00:00.000Z'),
      },
    ]);

    const masked = await reportsService.getRetentionReport(
      false,
      { from: '2026-11-01', to: '2026-11-28' },
      false,
    );

    expect(masked.summary.retentionRate).toBe(25);
    expect(masked.topCustomers[0]?.phone).toBe('********4567');
    expect(masked.topCustomers[0]?.lastOrderAt).toBe('2026-11-27T18:00:00.000Z');

    const unmasked = await reportsService.getRetentionReport(
      false,
      { from: '2026-11-01', to: '2026-11-28' },
      true,
    );

    expect(unmasked.topCustomers[0]?.phone).toBe('573001234567');
  });

  it('computes onTimeRate and handles empty preparation samples', async () => {
    vi.spyOn(reportsRepository, 'getPreparationTimes').mockResolvedValueOnce({
      sampleSize: 10,
      avgMinutes: 32.4,
      p50Minutes: 30,
      p90Minutes: 42,
      p95Minutes: 45,
      withinEstimateCount: 8,
    });

    const withData = await reportsService.getPreparationTimesReport(false, {
      from: '2026-11-01',
      to: '2026-11-28',
    });

    expect(withData.onTimeRate).toBe(80);
    expect(withData.p90Minutes).toBe(42);

    vi.spyOn(reportsRepository, 'getPreparationTimes').mockResolvedValueOnce({
      sampleSize: 0,
      avgMinutes: null,
      p50Minutes: null,
      p90Minutes: null,
      p95Minutes: null,
      withinEstimateCount: 0,
    });

    const empty = await reportsService.getPreparationTimesReport(false, {
      from: '2026-11-01',
      to: '2026-11-28',
    });

    expect(empty.onTimeRate).toBeNull();
  });
});
