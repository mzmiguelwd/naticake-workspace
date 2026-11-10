import { AlertCircle } from 'lucide-react';

import type { AuthApiError } from '../auth.api';
import {
  AUTH_MESSAGES,
  HTTP_TOO_MANY_REQUESTS,
  NETWORK_ERROR_STATUS,
  retryMinutes,
} from '../auth.constants';

type LoginErrorProps = {
  error: AuthApiError;
  onRetry: () => void;
};

function messageFor(error: AuthApiError): string {
  if (error.status === HTTP_TOO_MANY_REQUESTS) {
    return AUTH_MESSAGES.tooManyAttempts(retryMinutes(error.retryAfterSeconds));
  }
  if (error.status === NETWORK_ERROR_STATUS) return AUTH_MESSAGES.network;

  return error.message;
}

export function LoginError({ error, onRetry }: Readonly<LoginErrorProps>) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl bg-secondary-container/30 border border-secondary-container px-4 py-3 text-secondary mt-1 animate-in fade-in slide-in-from-top-1"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="flex flex-col gap-1 text-sm">
        <strong className="font-bold">{messageFor(error)}</strong>
        {error.status === NETWORK_ERROR_STATUS && (
          <button
            type="button"
            className="w-fit font-bold underline underline-offset-4 hover:opacity-80"
            onClick={onRetry}
          >
            Reintentar
          </button>
        )}
      </div>
    </div>
  );
}
