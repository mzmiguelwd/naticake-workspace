import { AlertCircle } from 'lucide-react';

import { Button } from '../Button';
import { UI_MESSAGES } from '../ui.messages';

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
      <h2 className="text-base font-bold text-on-surface">{UI_MESSAGES.error.title}</h2>
      <p className="max-w-md text-sm text-on-surface-variant">{message}</p>

      {requestId && (
        <p className="text-xs text-on-surface-variant">
          {UI_MESSAGES.error.reference} <span className="font-mono font-semibold">{requestId}</span>
        </p>
      )}

      <Button onClick={onRetry} className="mt-1">
        {UI_MESSAGES.retry}
      </Button>
    </section>
  );
}
