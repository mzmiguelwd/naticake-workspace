import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, AlertCircle } from 'lucide-react';

import { AuthApiError } from '../auth.api';
import { getLandingRoute, useAuthStore, authStore } from '../auth.store';

/** Where to go after login: the page the user was on (EC-06), only if it is an internal path.
 * Resolves the destination route after a successful login.
 * Prevents open redirects by ensuring the path is internal.
 */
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
    <form className="flex flex-col gap-4" onSubmit={handleLogin}>
      {/* Email Input */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-bold text-on-surface" htmlFor="email">
          Correo Electrónico
        </label>
        <div className="relative flex items-center">
          <Mail className="absolute left-3.5 text-outline w-5 h-5 pointer-events-none" />
          <input
            id="email"
            type="email"
            className="w-full h-12 pl-11 pr-4 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface text-sm placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:border-primary focus:ring-1 focus:ring-primary transition-all"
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

      {/* Password Input */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-bold text-on-surface" htmlFor="password">
          Contraseña
        </label>
        <div className="relative flex items-center">
          <Lock className="absolute left-3.5 text-outline w-5 h-5 pointer-events-none" />
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            className="w-full h-12 pl-11 pr-12 rounded-xl bg-surface-container-low border border-surface-container-high text-on-surface text-sm placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:border-primary focus:ring-1 focus:ring-primary transition-all"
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
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
          >
            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-secondary-container/30 border border-secondary-container px-4 py-3 text-secondary mt-1 animate-in fade-in slide-in-from-top-1"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="flex flex-col gap-1 text-sm">
            <strong className="font-bold">
              {error.status === 429
                ? `Demasiados intentos. Espera ${Math.max(1, Math.ceil((error.retryAfterSeconds ?? 900) / 60))} minutos.`
                : error.status === 0
                  ? 'Sin conexión al servidor'
                  : error.message}
            </strong>
            {error.status === 0 && (
              <button
                type="button"
                className="w-fit font-bold underline underline-offset-4 hover:opacity-80"
                onClick={() => void handleLogin()}
              >
                Reintentar
              </button>
            )}
          </div>
        </div>
      )}

      {/* Submit Button */}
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
