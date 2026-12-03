import { httpErrors } from '../../shared/errors/app-error.js';

/** Stable identifiers the frontend can rely on. */
export const CUSTOMERS_ERROR_CODES = {
  customerNotFound: 'CUSTOMER_NOT_FOUND',
  scopeMismatch: 'CUSTOMER_SCOPE_MISMATCH',
  customerConflict: 'CUSTOMER_CONFLICT',
  phoneAlreadyExists: 'CUSTOMER_PHONE_EXISTS',
  testPhoneConflict: 'CUSTOMER_TEST_PHONE_CONFLICT',
} as const;

/** Messages shown to the end user (Spanish). */
const ERROR_MESSAGES = {
  customerNotFound: 'El cliente no existe.',
  scopeMismatch: 'Ese teléfono pertenece a otro modo de operación (real o de prueba).',
  customerConflict: 'No fue posible resolver el cliente; reintenta.',
  phoneAlreadyExists: 'Ya existe un cliente registrado con ese número.',
  testPhoneConflict: 'Ese número está reservado para el modo de pruebas.',
} as const;

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const customersErrors = {
  customerNotFound: () =>
    httpErrors.notFound(CUSTOMERS_ERROR_CODES.customerNotFound, ERROR_MESSAGES.customerNotFound),

  scopeMismatch: () =>
    httpErrors.conflict(CUSTOMERS_ERROR_CODES.scopeMismatch, ERROR_MESSAGES.scopeMismatch),

  customerConflict: () =>
    httpErrors.conflict(CUSTOMERS_ERROR_CODES.customerConflict, ERROR_MESSAGES.customerConflict),

  phoneAlreadyExists: () =>
    httpErrors.conflict(
      CUSTOMERS_ERROR_CODES.phoneAlreadyExists,
      ERROR_MESSAGES.phoneAlreadyExists,
    ),

  testPhoneConflict: () =>
    httpErrors.conflict(CUSTOMERS_ERROR_CODES.testPhoneConflict, ERROR_MESSAGES.testPhoneConflict),
};
