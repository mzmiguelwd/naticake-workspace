import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { AuthApiError } from '../auth.api';
import { HTTP_UNAUTHORIZED } from '../auth.constants';
import { authStore, getLandingRoute, useAuthStore } from '../auth.store';
import { resolveDestination } from '../auth.utils';
import { LoginError } from './LoginError';

const INPUT_CLASS =
  'w-full h-12 pl-11 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface text-sm placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:border-primary focus:ring-1 focus:ring-primary transition-all';
const FIELD_ICON_CLASS = 'absolute left-3.5 text-outline w-5 h-5 pointer-events-none';
const LABEL_CLASS = 'text-sm font-bold text-on-surface';

export function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading, error } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  async function login() {
    try {
      const user = await authStore.login(email, password);
      navigate(resolveDestination(location.state, getLandingRoute(user)), { replace: true });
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
      <div className="flex flex-col gap-1.5">
        <label className={LABEL_CLASS} htmlFor="email">
          Correo electrónico
        </label>
        <div className="relative flex items-center">
          <Mail className={FIELD_ICON_CLASS} />
          <input
            id="email"
            type="email"
            className={`${INPUT_CLASS} pr-4`}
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
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={LABEL_CLASS} htmlFor="password">
          Contraseña
        </label>
        <div className="relative flex items-center">
          <Lock className={FIELD_ICON_CLASS} />
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            className={`${INPUT_CLASS} pr-12`}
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
            className="absolute right-1 w-10 h-10 flex items-center justify-center text-outline hover:text-on-surface active:scale-95 transition-all"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
          >
            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {error && <LoginError error={error} onRetry={() => void login()} />}

      <button
        type="submit"
        disabled={isLoading}
        className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-on-primary text-sm font-bold shadow-md hover:shadow-lg transition-all duration-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Ingresando...</span>
          </>
        ) : (
          <>
            <span>Iniciar sesión</span>
            <ArrowRight className="w-5 h-5" />
          </>
        )}
      </button>
    </form>
  );
}
