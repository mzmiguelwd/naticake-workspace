import { describe, expect, it } from 'vitest';

import { formatCatalogPrice } from '../catalog.utils';

describe('formatCatalogPrice', () => {
  it('formats prices with two decimal places and locale grouping', () => {
    expect(formatCatalogPrice(65000)).toBe('65.000,00');
    expect(formatCatalogPrice(65000.5)).toBe('65.000,50');
  });
});
