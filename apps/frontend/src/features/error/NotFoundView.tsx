import { AlertCircle, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { getLandingRoute, useAuthStore } from '../auth/auth.store';

export function NotFoundView() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 text-center">
      <div className="relative mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-primary/10">
        <AlertCircle className="h-10 w-10 text-primary" aria-hidden="true" />
      </div>

      <h1 className="mb-2 text-4xl font-bold tracking-tight text-on-surface">404</h1>

      <h2 className="mb-2 text-lg font-semibold text-on-surface">Página no encontrada</h2>

      <p className="mx-auto mb-8 max-w-xs text-sm text-on-surface-variant">
        Parece que te has perdido. La ruta que estás buscando no existe o no está disponible.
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
