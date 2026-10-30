import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, AlertCircle } from 'lucide-react';

import { AuthApiError } from '../auth.api';
import { getLandingRoute, useAuthStore, authStore } from '../auth.store';

/** Where to go after login: the page the user was on (EC-06), only if it is an internal path. */
function resolveDestination(state: unknown, fallback: string): string {
  const from = (state as { from?: { pathname?: unknown; search?: unknown } } | null)?.from;
  const pathname = typeof from?.pathname === 'string' ? from.pathname : '';
  const isInternal =
    pathname.startsWith('/') && !pathname.startsWith('//') && !pathname.includes('\\');
  if (!isInternal || pathname === '/' || pathname === '/login') return fallback;
  return `${pathname}${typeof from?.search === 'string' ? from.search : ''}`;
}

export function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading, error } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (event?: React.FormEvent) => {
    event?.preventDefault();

    try {
      const user = await authStore.login(email, password);
      navigate(resolveDestination(location.state, getLandingRoute(user)), { replace: true });
    } catch (loginError) {
      if (loginError instanceof AuthApiError && loginError.status === 401) {
        setPassword('');
      }
    }
  };

  return (
    <form className="flex flex-col gap-space-md" onSubmit={handleLogin}>
      <div className="flex flex-col gap-1.5">
        <label
          className="text-label-md text-on-surface font-medium flex items-center justify-between"
          htmlFor="email"
        >
          <span>Correo Electrónico</span>
        </label>
        <div className="relative flex items-center">
          <Mail className="absolute left-3.5 text-outline w-5 h-5 pointer-events-none" />
          <input
            id="email"
            type="email"
            className="w-full h-12 pl-11 pr-4 rounded-xl bg-surface-container-low text-on-surface text-body-md placeholder-outline focus:outline-none focus:bg-surface-container-high transition-colors"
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
        <label className="text-label-md text-on-surface font-medium" htmlFor="password">
          Contraseña
        </label>
        <div className="relative flex items-center">
          <Lock className="absolute left-3.5 text-outline w-5 h-5 pointer-events-none" />
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            className="w-full h-12 pl-11 pr-12 rounded-xl bg-surface-container-low text-on-surface text-body-md placeholder-outline focus:outline-none focus:bg-surface-container-high transition-colors"
            placeholder="Contraseña"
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
            className="absolute right-1 w-11 h-11 flex items-center justify-center text-outline active:scale-95"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-error-container px-3 py-3 text-on-error-container"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="flex flex-col gap-1 text-sm">
            <strong>
              {error.status === 429
                ? `Demasiados intentos, intenta en ${Math.max(1, Math.ceil((error.retryAfterSeconds ?? 900) / 60))} minutos`
                : error.status === 0
                  ? 'Sin conexión'
                  : error.message}
            </strong>
            {error.status === 0 && (
              <button
                type="button"
                className="w-fit font-medium underline underline-offset-2"
                onClick={() => void handleLogin()}
              >
                Reintentar
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary-container text-on-primary text-label-lg shadow-md transition-all duration-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Ingresando…</span>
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
