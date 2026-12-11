import { AlertCircle } from 'lucide-react';
import { UI_MESSAGES } from './ui.messages';

interface InlineAlertProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function InlineAlert({
  message,
  onRetry,
  retryLabel = UI_MESSAGES.retry,
  className = '',
}: Readonly<InlineAlertProps>) {
  return (
    <div
      role="alert"
      className={`flex items-center justify-between gap-3 rounded-2xl border border-error/20 bg-error/10 p-4 text-sm text-error ${className}`.trim()}
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="font-medium">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-lg border border-error/30 px-3 py-1 text-xs font-semibold transition-colors hover:bg-error/10"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}
