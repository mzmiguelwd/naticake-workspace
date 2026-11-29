import { AlertCircle } from 'lucide-react';

import { Button } from '../Button';

interface ErrorStateProps {
  message: string;
  requestId?: string;
  onRetry: () => void;
}

export function ErrorState({ message, requestId, onRetry }: Readonly<ErrorStateProps>) {
  return (
    <section
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-error/20 bg-error/5 px-6 py-10 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-error/10 text-error">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="text-base font-bold text-on-surface">No pudimos cargar la información</h2>
      <p className="max-w-md text-sm text-on-surface-variant">{message}</p>

      {requestId && (
        <p className="text-xs text-on-surface-variant">
          Código de referencia: <span className="font-mono font-semibold">{requestId}</span>
        </p>
      )}

      <Button onClick={onRetry} className="mt-1">
        Reintentar
      </Button>
    </section>
  );
}
