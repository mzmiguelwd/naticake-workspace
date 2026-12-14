import { describe, expect, it } from 'vitest';

import {
  canStepForward,
  fillSeriesGaps,
  formatBogotaDate,
  formatCop,
  formatMinutes,
  getPresetRange,
  percentOf,
  salesChannelKey,
  salesChannelKind,
  sortProducts,
  stepPeriod,
} from '../metrics.utils';

describe('metrics.utils', () => {
  it('formats dates in America/Bogota timezone', () => {
    // 2026-11-29T02:00:00Z is still 2026-11-28 21:00 in Bogota (-05:00)
    const utcLateNight = new Date('2026-11-29T02:00:00.000Z');
    expect(formatBogotaDate(utcLateNight)).toBe('2026-11-28');
  });

  it('computes day, week, and current month preset ranges', () => {
    const now = new Date('2026-11-28T16:00:00.000Z');

    expect(getPresetRange('day', now)).toEqual({
      from: '2026-11-28',
      to: '2026-11-28',
    });

    expect(getPresetRange('week', now)).toEqual({
      from: '2026-11-23',
      to: '2026-11-28',
    });

    expect(getPresetRange('month', now)).toEqual({
      from: '2026-11-01',
      to: '2026-11-28',
    });
  });

  it('formats COP currency values safely', () => {
    expect(formatCop('25000')).toMatch(/25\.000/);
    expect(formatCop('invalid')).toMatch(/0/);
  });

  it('formats preparation minutes and null values', () => {
    expect(formatMinutes(32.45)).toBe('32.5 min');
    expect(formatMinutes(null)).toBe('—');
  });
});

describe('period steps', () => {
  const today = '2026-12-10';

  it('steps days, weeks and months, never past today', () => {
    expect(stepPeriod('day', { from: '2026-12-09', to: '2026-12-09' }, 1, today)).toEqual({
      from: '2026-12-10',
      to: '2026-12-10',
    });
    expect(stepPeriod('day', { from: today, to: today }, 1, today)).toBeNull();
    expect(stepPeriod('week', { from: '2026-12-07', to: today }, -1, today)).toEqual({
      from: '2026-11-30',
      to: '2026-12-06',
    });
    expect(stepPeriod('month', { from: '2026-11-01', to: '2026-11-30' }, 1, today)).toEqual({
      from: '2026-12-01',
      to: today,
    });
    expect(stepPeriod('custom', { from: today, to: today }, -1, today)).toBeNull();
  });

  it('knows when "next" can move', () => {
    expect(canStepForward('day', { from: '2026-12-09', to: '2026-12-09' }, today)).toBe(true);
    expect(canStepForward('week', { from: '2026-12-07', to: today }, today)).toBe(false);
    expect(canStepForward('month', { from: '2026-11-01', to: '2026-11-30' }, today)).toBe(true);
  });
});

describe('breakdown helpers', () => {
  const products = [
    { productId: 'a', productName: 'A', categoryName: 'C', unitsSold: 3, grossAmount: '9000' },
    { productId: 'b', productName: 'B', categoryName: 'C', unitsSold: 5, grossAmount: '5000' },
  ];

  it('sorts products by units or revenue', () => {
    expect(sortProducts(products, 'units').map((p) => p.productId)).toEqual(['b', 'a']);
    expect(sortProducts(products, 'revenue').map((p) => p.productId)).toEqual(['a', 'b']);
  });

  it('rounds shares and avoids dividing by zero', () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(5, 0)).toBe(0);
  });

  it('keeps WhatsApp, store and event sales in separate channels', () => {
    expect(salesChannelKind({ source: 'WHATSAPP', eventId: null })).toBe('whatsapp');
    expect(salesChannelKind({ source: 'POS', eventId: null })).toBe('store');
    expect(salesChannelKind({ source: 'POS', eventId: 'event-1' })).toBe('event');
    expect(salesChannelKey({ source: 'WHATSAPP', eventId: null })).not.toBe(
      salesChannelKey({ source: 'POS', eventId: null }),
    );
  });

  it('draws days, weeks and months without sales at zero', () => {
    const point = (bucket: string, netSales: string) => ({
      bucket,
      ordersCount: 1,
      netSales,
      deliveryFees: '0',
      totalRevenue: netSales,
    });

    const days = fillSeriesGaps(
      [point('2026-12-01', '10000'), point('2026-12-03', '20000')],
      { from: '2026-12-01', to: '2026-12-04' },
      'day',
    );
    expect(days.map((item) => [item.bucket, item.netSales])).toEqual([
      ['2026-12-01', '10000'],
      ['2026-12-02', '0'],
      ['2026-12-03', '20000'],
      ['2026-12-04', '0'],
    ]);

    // 2026-12-01 is a Tuesday: its week starts on Monday 2026-11-30.
    const weeks = fillSeriesGaps([], { from: '2026-12-01', to: '2026-12-14' }, 'week');
    expect(weeks.map((item) => item.bucket)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14']);

    const months = fillSeriesGaps([], { from: '2026-11-15', to: '2027-01-02' }, 'month');
    expect(months.map((item) => item.bucket)).toEqual(['2026-11-01', '2026-12-01', '2027-01-01']);
  });
});
