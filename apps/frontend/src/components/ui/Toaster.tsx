import { AlertCircle, AlertTriangle, CheckCircle2, X } from 'lucide-react';

import { useAuthStore } from '../../features/auth/auth.store';
import { toast, type ToastVariant, useToasts } from '../../lib/toast.store';
import { visibleNavigation } from '../../routes/navigation';
import { UI_MESSAGES } from './ui.messages';

const VARIANT_STYLES: Record<ToastVariant, string> = {
  success: 'border-tertiary/30 bg-surface-container-lowest text-on-surface',
  error: 'border-error/30 bg-error-container text-on-error-container',
  warning: 'border-warning/30 bg-warning-container text-on-warning-container',
};

const ICON_STYLES: Record<ToastVariant, string> = {
  success: 'text-tertiary',
  error: 'text-error',
  warning: 'text-warning',
};

const ACTION_STYLES: Record<ToastVariant, string> = {
  success: 'text-primary hover:bg-primary/10',
  error: 'text-on-error-container hover:bg-error/10',
  warning: 'text-on-warning-container hover:bg-warning/15',
};

const VARIANT_ICON = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
} as const;

export function Toaster() {
  const toasts = useToasts();
  const auth = useAuthStore();
  const hasBottomNav = visibleNavigation(auth, 'bottom').length > 1;

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-4 z-80 flex flex-col items-end gap-2 transition-[bottom] duration-200 ease-out sm:bottom-6 sm:left-auto sm:w-96 ${
        hasBottomNav
          ? 'bottom-[calc(5rem+env(safe-area-inset-bottom)+var(--toast-offset,0px))]'
          : 'bottom-[calc(1rem+env(safe-area-inset-bottom)+var(--toast-offset,0px))]'
      }`}
    >
      {toasts.map((item) => {
        const Icon = VARIANT_ICON[item.variant];
        return (
          <output
            key={item.id}
            className={`pointer-events-auto flex w-full items-center gap-2.5 rounded-2xl border px-3.5 py-3 shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200 sm:gap-3 sm:px-4 ${VARIANT_STYLES[item.variant]}`}
          >
            <Icon className={`h-5 w-5 shrink-0 ${ICON_STYLES[item.variant]}`} aria-hidden="true" />
            <p className="min-w-0 flex-1 text-[13px] font-semibold leading-snug sm:text-sm">
              {item.message}
            </p>

            {item.action && (
              <button
                type="button"
                onClick={() => {
                  item.action?.onClick();
                  toast.dismiss(item.id);
                }}
                className={`shrink-0 whitespace-nowrap rounded-lg px-1.5 py-1 text-xs font-bold underline underline-offset-4 transition-colors active:scale-95 ${ACTION_STYLES[item.variant]}`}
              >
                {item.action.label}
              </button>
            )}

            <button
              type="button"
              onClick={() => toast.dismiss(item.id)}
              aria-label={UI_MESSAGES.closeNotification}
              className="-mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg opacity-70 transition-opacity hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </output>
        );
      })}
    </div>
  );
}
