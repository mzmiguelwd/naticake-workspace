const catalogPriceFormatter = new Intl.NumberFormat('es-CL', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCatalogPrice(price: number): string {
  return catalogPriceFormatter.format(price);
}
