export const COMBOS_PATHS = {
  list: '/',
  detail: '/:id',
  create: '/',
  update: '/:id',
  remove: '/:id',
} as const;

export const COMBO_NAME_MAX_LENGTH = 80;
export const COMBO_DESCRIPTION_MAX_LENGTH = 200;
export const COMBO_MAX_DISCOUNT = 1_000_000;
