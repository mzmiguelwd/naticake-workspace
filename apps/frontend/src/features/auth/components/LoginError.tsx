import { InlineAlert } from '../../../components/ui/InlineAlert';
import type { AuthApiError } from '../auth.api';
import { AUTH_MESSAGES, retryMinutes } from '../auth.constants';
import { HTTP_STATUS } from '../../../lib/http-status';

type LoginErrorProps = {
  error: AuthApiError;
  onRetry: () => void;
};

function messageFor(error: AuthApiError): string {
  if (error.status === HTTP_STATUS.tooManyRequests) {
    return AUTH_MESSAGES.tooManyAttempts(retryMinutes(error.retryAfterSeconds));
  }
  if (error.status === HTTP_STATUS.noResponse) return AUTH_MESSAGES.network;

  return error.message;
}

/** Why the login failed; a lost connection offers to retry. */
export function LoginError({ error, onRetry }: Readonly<LoginErrorProps>) {
  return (
    <InlineAlert
      message={messageFor(error)}
      onRetry={error.status === HTTP_STATUS.noResponse ? onRetry : undefined}
      className="mt-1 animate-in fade-in slide-in-from-top-1"
    />
  );
}
