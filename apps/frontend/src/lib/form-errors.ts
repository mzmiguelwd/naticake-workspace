import { ApiError } from './api-error';

export type FormErrors = {
  fields: Record<string, string>;
  general: string | null;
};

export const NO_ERRORS: FormErrors = { fields: {}, general: null };

/**
 * Splits an error into per-field messages and a general one.
 * `codeToField` maps business error codes (e.g. EMAIL_ALREADY_EXISTS) to the field they belong to.
 */
export function toFormErrors(
  error: unknown,
  fallbackMessage: string,
  codeToField: Readonly<Record<string, string>> = {},
): FormErrors {
  if (!(error instanceof ApiError)) return { fields: {}, general: fallbackMessage };

  const fields: Record<string, string> = {};
  for (const { field, message } of error.fieldErrors) {
    fields[field] ??= message;
  }

  const mappedField = error.code ? codeToField[error.code] : undefined;
  if (mappedField) fields[mappedField] = error.message;

  const hasFieldErrors = Object.keys(fields).length > 0;

  return { fields, general: hasFieldErrors ? null : error.message };
}
