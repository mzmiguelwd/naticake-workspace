// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../lib/api-error';
import { metricsApi } from '../metrics.api';
import type { ReportResponse, SalesReportData } from '../metrics.types';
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

const SALES_MOCK: ReportResponse<SalesReportData> = {
  data: {
    range: { from: '2026-10-30', to: '2026-11-28', groupBy: 'day' },
    summary: {
      ordersCount: 15,
      cancelledCount: 0,
      grossSubtotal: '300000',
      totalDiscount: '0',
      netSales: '300000',
      deliveryFees: '15000',
      totalRevenue: '315000',
      totalPaid: '315000',
      pendingBalance: '0',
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
    byPaymentMethod: [],
    byCombo: [],
    byChannel: [],
  },
};

function renderView() {
  return render(
    <MemoryRouter>
      <MetricsView />
    </MemoryRouter>,
  );
}

describe('MetricsView', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('loads the sales report', async () => {
    vi.spyOn(metricsApi, 'getSales').mockResolvedValue(SALES_MOCK);

    renderView();

    await waitFor(() => {
      expect(screen.getByText('Galleta Choco Chips')).toBeTruthy();
    });
    expect(screen.getByText('15')).toBeTruthy();
  });

  it('shows error state and retries on failure', async () => {
    const salesSpy = vi
      .spyOn(metricsApi, 'getSales')
      .mockRejectedValueOnce(new ApiError('Error al cargar reportes', 500, 'INTERNAL_ERROR'))
      .mockResolvedValueOnce(SALES_MOCK);

    renderView();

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
