import { describe, expect, it } from 'vitest';

import { dateRangeQuerySchema, salesReportQuerySchema } from '../reports.schemas.js';

describe('reports.schemas', () => {
  it('accepts a valid date range up to 366 days', () => {
    const result = dateRangeQuerySchema.safeParse({
      from: '2026-01-01',
      to: '2026-12-31',
    });

    expect(result.success).toBe(true);
  });

  it('rejects ranges where to is earlier than from', () => {
    const result = dateRangeQuerySchema.safeParse({
      from: '2026-11-28',
      to: '2026-11-01',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('mayor o igual');
    }
  });

  it('rejects ranges exceeding 366 days', () => {
    const result = dateRangeQuerySchema.safeParse({
      from: '2025-01-01',
      to: '2026-01-03',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('366 días');
    }
  });

  it('rejects invalid date formats', () => {
    const result = dateRangeQuerySchema.safeParse({
      from: '28/11/2026',
      to: '2026-11-28',
    });

    expect(result.success).toBe(false);
  });

  it('defaults groupBy to day in salesReportQuerySchema', () => {
    const result = salesReportQuerySchema.safeParse({
      from: '2026-11-01',
      to: '2026-11-28',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.groupBy).toBe('day');
    }
  });

  it('rejects unsupported groupBy values', () => {
    const result = salesReportQuerySchema.safeParse({
      from: '2026-11-01',
      to: '2026-11-28',
      groupBy: 'hour',
    });

    expect(result.success).toBe(false);
  });
});
