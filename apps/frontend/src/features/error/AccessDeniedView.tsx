import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { getLandingRoute, useAuthStore } from '../auth/auth.store';

export function AccessDeniedView() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-surface px-4 text-center">
      <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-error/10">
        <ShieldAlert className="h-10 w-10 text-error" aria-hidden="true" />
      </div>

      <h1 className="mb-2 text-4xl font-bold tracking-tight text-on-surface">403</h1>

      <h2 className="mb-2 text-lg font-semibold text-on-surface">
        No tienes acceso a esta sección
      </h2>

      <p className="mx-auto mb-8 max-w-xs text-sm text-on-surface-variant">
        Tu cuenta no tiene los permisos necesarios para acceder a esta página.
      </p>

      <Button
        icon={ArrowLeft}
        onClick={() => void navigate(user ? getLandingRoute(user) : '/', { replace: true })}
        className="h-12 px-6"
      >
        Ir a mi inicio
      </Button>
    </main>
  );
}
