/** Shown before amounts in inputs (`$ 11.000`). */
export const CURRENCY_SYMBOL = '$';

const COP_CURRENCY_FORMATTER = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const COP_NUMBER_FORMATTER = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Formats a numeric value as COP currency without decimals (e.g., "$ 11.000"). */
export function formatCurrency(amount: number): string {
  return COP_CURRENCY_FORMATTER.format(Math.round(amount));
}

/** Formats a numeric value with thousands separators only (e.g., "11.000"). */
export function formatAmount(amount: number): string {
  return COP_NUMBER_FORMATTER.format(Math.round(amount));
}
