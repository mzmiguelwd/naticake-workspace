import { formatAmount } from '../../utils/currency';

/** Formats a catalog price without decimals using COP thousands separators (e.g., "65.000"). */
export function formatCatalogPrice(price: number): string {
  return formatAmount(price);
}
