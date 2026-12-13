const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/** `45000` → `$45.000`. Non-breaking spaces are removed so WhatsApp never wraps the amount. */
export function formatCop(amount: number): string {
  return copFormatter.format(amount).replace(/\s/g, '');
}
