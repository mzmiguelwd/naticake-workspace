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
      <AlertCircle className="h-7 w-7 text-error" aria-hidden="true" />
      <h2 className="text-base font-bold text-on-surface">No pudimos cargar la información</h2>
      <p className="max-w-md text-sm text-on-surface-variant">{message}</p>

      {requestId && (
        <p className="text-xs text-on-surface-variant">Código de referencia: {requestId}</p>
      )}

      <Button onClick={onRetry} className="mt-1">
        Reintentar
      </Button>
    </section>
  );
}
