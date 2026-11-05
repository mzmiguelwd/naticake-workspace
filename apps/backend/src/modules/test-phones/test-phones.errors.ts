import { httpErrors } from '../../shared/errors/app-error.js';

export const testPhoneNotFound = () =>
  httpErrors.notFound('TEST_PHONE_NOT_FOUND', 'Teléfono de prueba no encontrado');
export const testPhoneDuplicate = () =>
  httpErrors.conflict('TEST_PHONE_ALREADY_EXISTS', 'El teléfono ya está registrado como prueba');
