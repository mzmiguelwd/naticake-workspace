import { useEffect, useRef, useState } from 'react';

import { LoadingState } from '../../components/ui/states/LoadingState';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { AsyncButton } from '../../components/ui/states/AsyncButton';
import { AccessDeniedView } from '../error/AccessDeniedView';
import { OfflineBanner } from '../../components/layout/app/OfflineBanner';
import { SuccessState } from '../../components/ui/states/SuccessState';
import { ConflictState } from '../../components/ui/states/ConflictState';

export function StateDemoView() {
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showOffline, setShowOffline] = useState(false);
  const [notice, setNotice] = useState('');

  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const later = (callback: () => void, ms: number) => {
    timers.current.push(window.setTimeout(callback, ms));
  };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 p-6">
      <header>
        <h1 className="text-2xl font-bold text-on-surface">Demostración de estados</h1>
        <p className="mt-2 text-sm text-on-surface-variant">
          Vista interna para revisar los estados reutilizables de HT-08.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">EC-01 · Carga inicial</h2>
        <LoadingState rows={3} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">EC-02 · Sin contenido</h2>
        <EmptyState
          title="Aún no hay productos"
          description="Crea tu primer producto para comenzar."
          action={
            <button
              type="button"
              onClick={() => setNotice('Acción de creación de ejemplo')}
              className="rounded-md bg-primary px-4 py-2 text-white"
            >
              Crear primer producto
            </button>
          }
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">EC-03 · Error recuperable</h2>
        <ErrorState
          message="No fue posible cargar los datos de ejemplo."
          requestId="demo-001"
          onRetry={() => setNotice('Reintento de ejemplo ejecutado')}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">EC-04 · Acción en progreso</h2>
        <AsyncButton
          isLoading={isLoading}
          loadingText="Guardando ejemplo…"
          onClick={() => {
            setIsLoading(true);
            later(() => setIsLoading(false), 1500);
          }}
        >
          Guardar ejemplo
        </AsyncButton>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">EC-05 · Acceso denegado</h2>
        <p className="text-sm text-on-surface-variant">Vista representativa del estado 403:</p>
        <div className="overflow-hidden rounded-xl border border-surface-variant">
          <AccessDeniedView />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">EC-06 · Sesión expirada</h2>
        <p className="text-sm text-on-surface-variant">
          La renovación real depende de la integración de autenticación. Este ejemplo representa el
          mensaje previo a volver a iniciar sesión.
        </p>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          Tu sesión ha expirado. Debes iniciar sesión nuevamente.
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">EC-07 · Sin conexión</h2>
        <button
          type="button"
          onClick={() => setShowOffline((current) => !current)}
          className="rounded-md border border-surface-variant px-4 py-2"
        >
          {showOffline ? 'Ocultar demostración' : 'Mostrar banner offline'}
        </button>
        {showOffline && <OfflineBanner />}
        <p className="text-sm text-on-surface-variant">
          El banner real responde al estado de conexión del navegador. Esta sección permite
          comprobar su apariencia cuando el navegador detecta que no hay conexión.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">EC-08 · Operación exitosa</h2>
        <button
          type="button"
          onClick={() => {
            setShowSuccess(true);
            later(() => setShowSuccess(false), 3000);
          }}
          className="rounded-md bg-primary px-4 py-2 text-white"
        >
          Mostrar confirmación
        </button>
        {showSuccess && <SuccessState message="Operación completada correctamente." />}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">EC-09 · Conflicto de concurrencia</h2>
        <ConflictState
          onRefresh={() => setNotice('Actualización de ejemplo solicitada')}
          onRetry={() => setNotice('Reintento de ejemplo solicitado')}
        />
      </section>

      {notice && (
        <p role="status" className="rounded-md bg-surface-container-low p-3 text-sm">
          {notice}
        </p>
      )}
    </main>
  );
}
