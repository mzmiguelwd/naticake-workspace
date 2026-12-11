import { InlineAlert } from '../../../components/ui/InlineAlert';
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

/** Why the login failed; a lost connection offers to retry. */
export function LoginError({ error, onRetry }: Readonly<LoginErrorProps>) {
  return (
    <InlineAlert
      message={messageFor(error)}
      onRetry={error.status === NETWORK_ERROR_STATUS ? onRetry : undefined}
      className="mt-1 animate-in fade-in slide-in-from-top-1"
    />
  );
}
