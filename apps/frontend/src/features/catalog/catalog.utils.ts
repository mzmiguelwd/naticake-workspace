import { formatAmount } from '../../utils/currency';
import type { ProductStatusFilter } from './catalog.constants';
import type { Category, Product } from './catalog.types';

/** Formats a catalog price without decimals using COP thousands separators (e.g., "65.000"). */
export function formatCatalogPrice(price: number): string {
  return formatAmount(price);
}

export interface CatalogFilterValues {
  query: string;
  categoryId: number | 'all';
  status: ProductStatusFilter;
}

/** Products matching the category, the status and a search over name and description. */
export function filterCatalogProducts(products: Product[], filters: CatalogFilterValues) {
  const query = filters.query.trim().toLowerCase();
  return products.filter((product) => {
    if (filters.categoryId !== 'all' && product.categoryId !== filters.categoryId) return false;
    if (filters.status === 'ACTIVE' && !product.isActive) return false;
    if (filters.status === 'INACTIVE' && product.isActive) return false;
    if (!query) return true;
    return [product.name, product.description ?? ''].join(' ').toLowerCase().includes(query);
  });
}

/**
 * Categories to show: the picked one (or all) and, while searching or filtering by status, only
 * those with a matching product.
 */
export function visibleCategories(
  categories: Category[],
  matches: Product[],
  filters: CatalogFilterValues,
): Category[] {
  const base =
    filters.categoryId === 'all'
      ? categories
      : categories.filter((category) => category.id === filters.categoryId);
  const narrowsProducts = filters.query.trim().length > 0 || filters.status !== 'ALL';
  if (!narrowsProducts) return base;
  const withMatches = new Set(matches.map((product) => product.categoryId));
  return base.filter((category) => withMatches.has(category.id));
}
