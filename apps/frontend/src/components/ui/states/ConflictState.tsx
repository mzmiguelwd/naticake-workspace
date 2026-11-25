import { AlertTriangle } from 'lucide-react';

import { Button } from '../Button';

interface ConflictStateProps {
  onRefresh: () => void;
  onRetry: () => void;
}

export function ConflictState({ onRefresh, onRetry }: Readonly<ConflictStateProps>) {
  return (
    <section
      role="alert"
      className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-bold">Este registro cambió mientras lo editabas</h2>
          <p className="mt-1 text-xs leading-relaxed text-amber-900/80">
            Actualiza la información antes de continuar para evitar sobrescribir los cambios de otra
            persona.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Button size="sm" onClick={onRefresh}>
          Actualizar registro
        </Button>
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Intentar de nuevo
        </Button>
      </div>
    </section>
  );
}
