import { httpErrors } from '../../shared/errors/app-error.js';

export const COMBOS_ERROR_CODES = {
  comboNotFound: 'COMBO_NOT_FOUND',
} as const;

/** Messages shown to the end user (Spanish). */
const ERROR_MESSAGES = {
  comboNotFound: 'Combo no encontrado.',
} as const;

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const combosErrors = {
  comboNotFound: () =>
    httpErrors.notFound(COMBOS_ERROR_CODES.comboNotFound, ERROR_MESSAGES.comboNotFound),
};
