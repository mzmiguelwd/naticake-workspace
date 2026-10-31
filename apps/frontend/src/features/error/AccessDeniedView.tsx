import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

import { getLandingRoute, useAuthStore } from '../auth/auth.store';

export function AccessDeniedView() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-surface px-margin-mobile text-center">
      <div className="w-24 h-24 bg-error-container/30 rounded-full flex items-center justify-center mb-space-lg">
        <ShieldAlert className="w-10 h-10 text-primary" />
      </div>

      <h1 className="font-display-lg text-display-lg font-bold text-on-surface mb-2 tracking-tight">
        403
      </h1>

      <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface mb-2">
        No tienes acceso a esta sección
      </h2>

      <p className="font-body-md text-body-md text-on-surface-variant mb-space-xl max-w-xs mx-auto">
        Tu cuenta no tiene los permisos necesarios para acceder a esta página.
      </p>

      <button
        type="button"
        onClick={() => navigate(user ? getLandingRoute(user) : '/', { replace: true })}
        className="h-14 px-8 rounded-xl bg-primary text-on-primary font-label-lg text-label-lg font-semibold flex items-center justify-center gap-2 shadow-md active:scale-95 transition-transform"
      >
        <ArrowLeft className="w-5 h-5" />
        Ir a mi inicio
      </button>
    </div>
  );
}
