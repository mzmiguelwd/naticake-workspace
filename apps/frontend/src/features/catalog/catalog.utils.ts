import { formatAmount } from '../../utils/currency';
import type { ProductChannelFilter, ProductStatusFilter } from './catalog.constants';
import type { Category, Product } from './catalog.types';

/** Formats a catalog price without decimals using COP thousands separators (e.g., "65.000"). */
export function formatCatalogPrice(price: number): string {
  return formatAmount(price);
}

export interface CatalogFilterValues {
  query: string;
  categoryId: number | 'all';
  status: ProductStatusFilter;
  channel: ProductChannelFilter;
}

export const NO_CATALOG_FILTERS: CatalogFilterValues = {
  query: '',
  categoryId: 'all',
  status: 'ALL',
  channel: 'ALL',
};

/** Whether any filter narrows what the catalog shows. */
export function hasCatalogFilters(filters: CatalogFilterValues): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.categoryId !== 'all' ||
    filters.status !== 'ALL' ||
    filters.channel !== 'ALL'
  );
}

/** Products matching the category, the status, the channel and a search over name and description. */
export function filterCatalogProducts(products: Product[], filters: CatalogFilterValues) {
  const query = filters.query.trim().toLowerCase();
  return products.filter((product) => {
    if (filters.categoryId !== 'all' && product.categoryId !== filters.categoryId) return false;
    if (filters.status === 'ACTIVE' && !product.isActive) return false;
    if (filters.status === 'INACTIVE' && product.isActive) return false;
    if (filters.channel === 'WHATSAPP' && !product.availableOnWhatsApp) return false;
    if (filters.channel === 'STORE_ONLY' && product.availableOnWhatsApp) return false;
    if (!query) return true;
    return [product.name, product.description ?? ''].join(' ').toLowerCase().includes(query);
  });
}

/**
 * Categories to show: the picked one (or all) and, while searching or filtering by status or
 * channel, only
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
  const narrowsProducts =
    filters.query.trim().length > 0 || filters.status !== 'ALL' || filters.channel !== 'ALL';
  if (!narrowsProducts) return base;
  const withMatches = new Set(matches.map((product) => product.categoryId));
  return base.filter((category) => withMatches.has(category.id));
}
