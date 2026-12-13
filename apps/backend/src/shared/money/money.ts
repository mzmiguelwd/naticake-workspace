/**
 * Money helpers. Amounts are Colombian pesos with up to two decimals; arithmetic that compares
 * or accumulates amounts runs in integer cents to avoid floating-point drift.
 */

/** 11000.5 → 1100050. Rounds half away from zero, like the database NUMERIC(…, 2) columns. */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/** 1100050 → 11000.5 */
export function fromCents(cents: number): number {
  return cents / 100;
}

/** Rounds an amount to two decimals, e.g. a line total (price × quantity). */
export function roundMoney(amount: number): number {
  return Number(amount.toFixed(2));
}
