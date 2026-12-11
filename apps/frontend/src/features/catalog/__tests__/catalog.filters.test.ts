import { describe, expect, it } from 'vitest';

import { CATALOG_VIEW_MESSAGES } from '../catalog.constants';
import type { Category, Product } from '../catalog.types';
import { filterCatalogProducts, visibleCategories } from '../catalog.utils';

const category = (id: number, name: string) => ({ id, name, sortOrder: id }) as Category;
const product = (id: string, categoryId: number, name: string, extra: Partial<Product> = {}) =>
  ({ id, categoryId, name, description: null, isActive: true, ...extra }) as Product;

const CATEGORIES = [category(1, 'Galletas'), category(2, 'Bebidas')];
const PRODUCTS = [
  product('a', 1, 'Choco Chips', { description: 'Con nueces' }),
  product('b', 1, 'Red Velvet', { isActive: false }),
  product('c', 2, 'Café'),
];
const ALL = { query: '', categoryId: 'all' as const, status: 'ALL' as const };

describe('filterCatalogProducts', () => {
  const ids = (filters: Parameters<typeof filterCatalogProducts>[1]) =>
    filterCatalogProducts(PRODUCTS, filters).map((item) => item.id);

  it('filters by category, status and text over name and description', () => {
    expect(ids(ALL)).toEqual(['a', 'b', 'c']);
    expect(ids({ ...ALL, categoryId: 2 })).toEqual(['c']);
    expect(ids({ ...ALL, status: 'INACTIVE' })).toEqual(['b']);
    expect(ids({ ...ALL, query: ' NUECES ' })).toEqual(['a']);
  });
});

describe('visibleCategories', () => {
  it('keeps empty categories unless products are being narrowed', () => {
    const none = filterCatalogProducts(PRODUCTS, { ...ALL, query: 'café' });
    expect(visibleCategories(CATEGORIES, PRODUCTS, ALL).map((c) => c.id)).toEqual([1, 2]);
    expect(visibleCategories(CATEGORIES, none, { ...ALL, query: 'café' }).map((c) => c.id)).toEqual(
      [2],
    );
    expect(
      visibleCategories(CATEGORIES, PRODUCTS, { ...ALL, categoryId: 1 }).map((c) => c.id),
    ).toEqual([1]);
  });
});

describe('catalog count', () => {
  it('says products and categories in singular or plural', () => {
    expect(CATALOG_VIEW_MESSAGES.count(1, 1)).toBe('1 producto en 1 categoría');
    expect(CATALOG_VIEW_MESSAGES.count(5, 2)).toBe('5 productos en 2 categorías');
    expect(CATALOG_VIEW_MESSAGES.results(1)).toBe('1 resultado');
  });
});
