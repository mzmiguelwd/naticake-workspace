import { HTTP_STATUS } from './http-status';

/** Validation problem on one field, as sent by the API in `details`. */
export type FieldError = {
  field: string;
  message: string;
};

function isFieldError(item: unknown): item is FieldError {
  const candidate = item as Partial<FieldError> | null;

  return typeof candidate?.field === 'string' && typeof candidate.message === 'string';
}

/** Keeps only well-formed `{ field, message }` entries; anything else is ignored. */
function parseFieldErrors(details: unknown): FieldError[] {
  return Array.isArray(details) ? details.filter(isFieldError) : [];
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly details: unknown;
  readonly fieldErrors: FieldError[];

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.fieldErrors = parseFieldErrors(details);
  }
}

/** Any thrown value as an ApiError: API errors pass through, anything else gets `fallbackMessage`. */
export function toApiError(error: unknown, fallbackMessage: string): ApiError {
  return error instanceof ApiError ? error : new ApiError(fallbackMessage, HTTP_STATUS.noResponse);
}

/** The message to show for any thrown value: the API's, or `fallbackMessage`. */
export function apiErrorMessage(error: unknown, fallbackMessage: string): string {
  return toApiError(error, fallbackMessage).message;
}

/** For a form without per-field errors: the first field problem, or the general message. */
export function apiErrorSummary(error: ApiError): string {
  return error.fieldErrors[0]?.message ?? error.message;
}
