import { ArrowRight, Eye, EyeOff, Lock, User } from 'lucide-react';
import { useRef, useState, type SubmitEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { AuthApiError } from '../auth.api';
import { HTTP_UNAUTHORIZED } from '../auth.constants';
import { authStore, getLandingRoute, useAuthStore } from '../auth.store';
import { resolveDestination } from '../auth.utils';
import { LoginError } from './LoginError';

const FIELD_ICON_CLASS = 'pointer-events-none absolute left-3.5 h-5 w-5 text-outline';

export function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading, error } = useAuthStore();

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  async function login() {
    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setValidationError('Ingresa tu usuario y contraseña para continuar.');
      return;
    }

    setValidationError(null);
    try {
      const user = await authStore.login(trimmedUsername, password);
      void navigate(resolveDestination(location.state, getLandingRoute(user)), { replace: true });
    } catch (loginError) {
      // The store already exposes the error; only a wrong password clears the field.
      if (loginError instanceof AuthApiError && loginError.status === HTTP_UNAUTHORIZED) {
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
      <FormField id="username" label="Usuario">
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
              placeholder="Ingresa tu usuario"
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

      <FormField id="password" label="Contraseña">
        {(aria) => (
          <div className="relative flex items-center">
            <Lock className={FIELD_ICON_CLASS} aria-hidden="true" />
            <input
              ref={passwordInputRef}
              id="password"
              type={showPassword ? 'text' : 'password'}
              enterKeyHint="go"
              {...aria}
              className={`${FORM_CONTROL_CLASS} h-12 pl-11 pr-12 text-base`}
              placeholder="Ingresa tu contraseña"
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
            <button
              type="button"
              disabled={isLoading}
              aria-pressed={showPassword}
              className="absolute right-1 flex h-10 w-10 items-center justify-center rounded-lg text-outline transition-all hover:text-on-surface active:scale-95 disabled:opacity-50"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Eye className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        )}
      </FormField>

      {validationError && <InlineAlert message={validationError} className="mt-1" />}
      {!validationError && error && <LoginError error={error} onRetry={() => void login()} />}

      <Button
        type="submit"
        isLoading={isLoading}
        loadingText="Ingresando…"
        className="mt-2 h-12 w-full"
      >
        <span>Iniciar sesión</span>
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </Button>
    </form>
  );
}
