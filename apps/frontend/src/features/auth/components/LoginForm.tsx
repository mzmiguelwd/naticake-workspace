import { ArrowRight, Lock, User } from 'lucide-react';
import { useRef, useState, type SubmitEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { AuthApiError } from '../auth.api';
import { LOGIN_MESSAGES as M } from '../auth.constants';
import { getLandingRoute } from '../../../routes/navigation';
import { authStore, useAuthStore } from '../auth.store';
import { resolveDestination } from '../auth.utils';
import { LoginError } from './LoginError';
import { HTTP_STATUS } from '../../../lib/http-status';

const FIELD_ICON_CLASS = 'pointer-events-none absolute left-3.5 h-5 w-5 text-outline';

/** Username and password; a wrong password clears the field and focuses it again. */
export function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading, error } = useAuthStore();

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  async function login() {
    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setValidationError(M.missingFields);
      return;
    }

    setValidationError(null);
    try {
      await authStore.login(trimmedUsername, password);
      const landing = getLandingRoute(authStore.getSnapshot());
      void navigate(resolveDestination(location.state, landing), { replace: true });
    } catch (loginError) {
      // The store already exposes the error; only a wrong password clears the field.
      if (loginError instanceof AuthApiError && loginError.status === HTTP_STATUS.unauthorized) {
        setPassword('');
        passwordInputRef.current?.focus();
      }
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void login();
  }

  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <FormField id="username" label={M.username}>
        {(aria) => (
          <div className="relative flex items-center">
            <User className={FIELD_ICON_CLASS} aria-hidden="true" />
            <input
              id="username"
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              {...aria}
              className={`${FORM_CONTROL_CLASS} h-12 pl-11 pr-4 text-base`}
              placeholder={M.usernamePlaceholder}
              value={username}
              required
              autoComplete="username"
              disabled={isLoading}
              onChange={(event) => {
                setUsername(event.target.value);
                setValidationError(null);
                authStore.clearError();
              }}
            />
          </div>
        )}
      </FormField>

      <FormField id="password" label={M.password}>
        {(aria) => (
          <PasswordInput
            inputRef={passwordInputRef}
            leading={<Lock className={FIELD_ICON_CLASS} aria-hidden="true" />}
            id="password"
            enterKeyHint="go"
            {...aria}
            className={`${FORM_CONTROL_CLASS} h-12 pl-11 text-base`}
            placeholder={M.passwordPlaceholder}
            value={password}
            required
            autoComplete="current-password"
            disabled={isLoading}
            onChange={(event) => {
              setPassword(event.target.value);
              setValidationError(null);
              authStore.clearError();
            }}
          />
        )}
      </FormField>

      {validationError && <InlineAlert message={validationError} className="mt-1" />}
      {!validationError && error && <LoginError error={error} onRetry={() => void login()} />}

      <Button
        type="submit"
        isLoading={isLoading}
        loadingText={M.submitting}
        className="mt-2 h-12 w-full"
      >
        <span>{M.submit}</span>
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </Button>
    </form>
  );
}
