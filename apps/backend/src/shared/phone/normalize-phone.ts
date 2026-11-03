import { httpErrors } from '../errors/app-error.js';

/** International input only: never infer a country or remove arbitrary characters. */
export function normalizePhone(input: string): string {
  const value = input.trim();
  const phone = value.replace(/ /g, '').replace(/^\+/, '');
  if (!/^\+?[0-9]+(?: +[0-9]+)*$/.test(value) || !/^[1-9][0-9]{7,14}$/.test(phone)) {
    throw httpErrors.unprocessable(
      'VALIDATION_ERROR',
      'Indica un teléfono internacional de 8 a 15 dígitos',
      [{ field: 'phone', message: 'Incluye el indicativo del país; usa solo dígitos y espacios' }],
    );
  }
  return phone;
}
