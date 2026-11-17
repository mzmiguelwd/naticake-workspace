import { httpErrors } from '../../shared/errors/app-error.js';

/** Stable identifiers the frontend can rely on. */
export const TEST_PHONES_ERROR_CODES = {
  notFound: 'TEST_PHONE_NOT_FOUND',
  alreadyRegistered: 'TEST_PHONE_ALREADY_EXISTS',
  phoneInUseByRealCustomer: 'PHONE_IN_USE_BY_REAL_CUSTOMER',
} as const;

/** Messages shown to the end user (Spanish). */
const ERROR_MESSAGES = {
  notFound: 'Teléfono de prueba no encontrado',
  alreadyRegistered: 'El teléfono ya está registrado como prueba',
  phoneInUseByRealCustomer:
    'El teléfono no puede registrarse como prueba porque pertenece a un cliente real',
} as const;

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const testPhonesErrors = {
  notFound: () => httpErrors.notFound(TEST_PHONES_ERROR_CODES.notFound, ERROR_MESSAGES.notFound),

  alreadyRegistered: () =>
    httpErrors.conflict(
      TEST_PHONES_ERROR_CODES.alreadyRegistered,
      ERROR_MESSAGES.alreadyRegistered,
    ),

  phoneInUseByRealCustomer: () =>
    httpErrors.conflict(
      TEST_PHONES_ERROR_CODES.phoneInUseByRealCustomer,
      ERROR_MESSAGES.phoneInUseByRealCustomer,
    ),
};
