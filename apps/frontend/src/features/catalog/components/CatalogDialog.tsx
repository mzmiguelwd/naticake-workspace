import type { ReactNode } from 'react';
import { X } from 'lucide-react';

const SIZE_CLASSES = { md: 'max-w-md', lg: 'max-w-lg' } as const;

type CatalogDialogProps = {
  title: string;
  size?: keyof typeof SIZE_CLASSES;
  onClose: () => void;
  children: ReactNode;
};

export function CatalogDialog({
  title,
  size = 'md',
  onClose,
  children,
}: Readonly<CatalogDialogProps>) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[88vh] w-full ${SIZE_CLASSES[size]} overflow-y-auto rounded-2xl bg-surface p-4 shadow-2xl`}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-on-surface">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full p-2 hover:bg-surface-variant/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

type CatalogDialogActionsProps = {
  submitting: boolean;
  submitLabel: string;
  onCancel: () => void;
};

export function CatalogDialogActions({
  submitting,
  submitLabel,
  onCancel,
}: Readonly<CatalogDialogActionsProps>) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="rounded-xl border border-surface-variant px-3 py-2 text-sm font-medium"
      >
        Cancelar
      </button>
      <button
        type="submit"
        disabled={submitting}
        className="rounded-xl bg-primary px-3 py-2 text-sm font-bold text-on-primary disabled:opacity-60"
      >
        {submitting ? 'Guardando…' : submitLabel}
      </button>
    </div>
  );
}
