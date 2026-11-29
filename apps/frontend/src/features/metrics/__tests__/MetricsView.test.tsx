// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../lib/api-error';
import { metricsApi } from '../metrics.api';
import { MetricsView } from '../MetricsView';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 300 }}>{children}</div>
    ),
  };
});

const SALES_MOCK = {
  data: {
    range: { from: '2026-10-30', to: '2026-11-28', groupBy: 'day' as const },
    summary: {
      ordersCount: 15,
      grossSubtotal: '300000',
      netSales: '300000',
      totalRevenue: '315000',
      deliveryFees: '15000',
      avgTicket: '21000',
    },
    series: [
      {
        bucket: '2026-11-28',
        ordersCount: 15,
        netSales: '300000',
        deliveryFees: '15000',
        totalRevenue: '315000',
      },
    ],
    topProducts: [
      {
        productId: 'prod-1',
        productName: 'Galleta Choco Chips',
        categoryName: 'Galletas',
        unitsSold: 24,
        grossAmount: '264000',
      },
    ],
    byCategory: [{ categoryId: 1, categoryName: 'Galletas', unitsSold: 24, grossAmount: '264000' }],
  },
};

const RETENTION_MOCK = {
  data: {
    range: { from: '2026-10-30', to: '2026-11-28' },
    summary: {
      totalCustomers: 10,
      newCustomers: 6,
      returningCustomers: 4,
      retentionRate: 40,
    },
    topCustomers: [
      {
        phone: '********4567',
        name: 'Laura Gómez',
        ordersCount: 4,
        totalSpent: '88000',
        lastOrderAt: '2026-11-27T18:00:00.000Z',
      },
    ],
  },
};

const PREP_MOCK = {
  data: {
    range: { from: '2026-10-30', to: '2026-11-28' },
    sampleSize: 12,
    avgMinutes: 31.5,
    p50Minutes: 30,
    p90Minutes: 41,
    p95Minutes: 45,
    withinEstimateCount: 10,
    onTimeRate: 83.3,
  },
};

describe('MetricsView', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('loads reports and switches between Sales, Retention, and Prep tabs', async () => {
    vi.spyOn(metricsApi, 'getSales').mockResolvedValue(SALES_MOCK);
    vi.spyOn(metricsApi, 'getRetention').mockResolvedValue(RETENTION_MOCK);
    vi.spyOn(metricsApi, 'getPreparationTimes').mockResolvedValue(PREP_MOCK);

    render(<MetricsView />);

    await waitFor(() => {
      expect(screen.getByText('Galleta Choco Chips')).toBeTruthy();
    });
    expect(screen.getByText('15')).toBeTruthy();

    fireEvent.click(screen.getByText('Retención'));
    expect(screen.getByText('40%')).toBeTruthy();
    expect(screen.getByText('Laura Gómez')).toBeTruthy();

    fireEvent.click(screen.getByText('Cocina'));
    expect(screen.getByText('83.3%')).toBeTruthy();
    expect(screen.getByText('31.5 min')).toBeTruthy();
  });

  it('shows error state and retries on failure', async () => {
    const salesSpy = vi
      .spyOn(metricsApi, 'getSales')
      .mockRejectedValueOnce(new ApiError('Error al cargar reportes', 500, 'INTERNAL_ERROR'))
      .mockResolvedValueOnce(SALES_MOCK);
    vi.spyOn(metricsApi, 'getRetention').mockResolvedValue(RETENTION_MOCK);
    vi.spyOn(metricsApi, 'getPreparationTimes').mockResolvedValue(PREP_MOCK);

    render(<MetricsView />);

    await waitFor(() => {
      expect(screen.getByText('Error al cargar reportes')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /reintentar/i }));

    await waitFor(() => {
      expect(screen.getByText('Galleta Choco Chips')).toBeTruthy();
    });
    expect(salesSpy).toHaveBeenCalledTimes(2);
  });
});
