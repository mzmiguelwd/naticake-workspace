import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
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

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  async function login() {
    try {
      const user = await authStore.login(email.trim(), password);
      void navigate(resolveDestination(location.state, getLandingRoute(user)), { replace: true });
    } catch (loginError) {
      // The store already exposes the error; only a wrong password clears the field.
      if (loginError instanceof AuthApiError && loginError.status === HTTP_UNAUTHORIZED) {
        setPassword('');
      }
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void login();
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <FormField id="email" label="Correo electrónico">
        {(aria) => (
          <div className="relative flex items-center">
            <Mail className={FIELD_ICON_CLASS} aria-hidden="true" />
            <input
              id="email"
              type="email"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              {...aria}
              className={`${FORM_CONTROL_CLASS} h-12 pl-11 pr-4`}
              placeholder="correo@naticake.com"
              value={email}
              required
              autoComplete="username"
              disabled={isLoading}
              onChange={(event) => {
                setEmail(event.target.value);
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
              id="password"
              type={showPassword ? 'text' : 'password'}
              {...aria}
              className={`${FORM_CONTROL_CLASS} h-12 pl-11 pr-12`}
              placeholder="Ingresa tu contraseña"
              value={password}
              required
              autoComplete="current-password"
              disabled={isLoading}
              onChange={(event) => {
                setPassword(event.target.value);
                authStore.clearError();
              }}
            />
            <button
              type="button"
              disabled={isLoading}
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

      {error && <LoginError error={error} onRetry={() => void login()} />}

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
