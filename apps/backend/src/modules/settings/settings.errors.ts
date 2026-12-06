import { httpErrors } from '../../shared/errors/app-error.js';

/** Stable identifiers the frontend can rely on. */
export const SETTINGS_ERROR_CODES = {
  exceptionNotFound: 'HOURS_EXCEPTION_NOT_FOUND',
  exceptionInPast: 'HOURS_EXCEPTION_IN_PAST',
  exceptionTooFar: 'HOURS_EXCEPTION_TOO_FAR',
} as const;

/** Messages shown to the end user (Spanish). */
const ERROR_MESSAGES = {
  exceptionNotFound: 'No hay un horario especial para esa fecha.',
  exceptionInPast: 'No puedes cambiar el horario de una fecha que ya pasó.',
  exceptionTooFar: 'Solo puedes programar horarios especiales hasta un año adelante.',
} as const;

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const settingsErrors = {
  exceptionNotFound: () =>
    httpErrors.notFound(SETTINGS_ERROR_CODES.exceptionNotFound, ERROR_MESSAGES.exceptionNotFound),

  exceptionInPast: () =>
    httpErrors.unprocessable(SETTINGS_ERROR_CODES.exceptionInPast, ERROR_MESSAGES.exceptionInPast),

  exceptionTooFar: () =>
    httpErrors.unprocessable(SETTINGS_ERROR_CODES.exceptionTooFar, ERROR_MESSAGES.exceptionTooFar),
};
