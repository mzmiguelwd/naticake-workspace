/** Preset reasons for a manual discount; "Otro" lets the cashier type one. */
export const DISCOUNT_REASON_OPTIONS = [
  'Cliente frecuente',
  'Cortesía',
  'Ajuste especial',
] as const;

export const OTHER_DISCOUNT_REASON = 'Otro';

/** Same rules as the API (orders.constants.ts). */
export const MIN_DELIVERY_ADDRESS_LENGTH = 10;
export const DISCOUNT_REASON_MAX_LENGTH = 200;
