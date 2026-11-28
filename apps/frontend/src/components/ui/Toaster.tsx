import { AlertCircle, AlertTriangle, CheckCircle2, X } from 'lucide-react';

import { toast, type ToastVariant, useToasts } from '../../lib/toast.store';

const VARIANT_STYLES: Record<ToastVariant, string> = {
  success: 'border-tertiary/30 bg-surface-container-lowest text-on-surface',
  error: 'border-error/30 bg-error/10 text-error',
  warning: 'border-amber-300 bg-amber-50 text-amber-950',
};

const VARIANT_ICON = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
} as const;

export function Toaster() {
  const toasts = useToasts();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-20 right-4 left-4 z-50 flex flex-col items-end gap-2 sm:bottom-6 sm:left-auto sm:w-96"
    >
      {toasts.map((item) => {
        const Icon = VARIANT_ICON[item.variant];
        return (
          <output
            key={item.id}
            className={`pointer-events-auto flex w-full items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg ${VARIANT_STYLES[item.variant]}`}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="flex-1 text-sm font-semibold">{item.message}</p>
            <button
              type="button"
              onClick={() => toast.dismiss(item.id)}
              aria-label="Cerrar notificación"
              className="flex h-7 w-7 items-center justify-center rounded-lg opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </output>
        );
      })}
    </div>
  );
}
