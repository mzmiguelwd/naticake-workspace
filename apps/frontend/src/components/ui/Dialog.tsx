import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

const SIZE_CLASSES = {
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
  '4xl': 'max-w-4xl',
} as const;

type DialogProps = {
  title: string;
  size?: keyof typeof SIZE_CLASSES;
  headerBadge?: ReactNode;
  onClose: () => void;
  children: ReactNode;
};

export function Dialog({
  title,
  size = 'md',
  headerBadge,
  onClose,
  children,
}: Readonly<DialogProps>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (!dialog.open) {
      dialog.showModal();
    }

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target === dialog) onCloseRef.current();
    };

    dialog.addEventListener('click', handleBackdropClick);

    return () => {
      dialog.removeEventListener('click', handleBackdropClick);
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`m-auto max-h-[88vh] w-[calc(100%-2rem)] ${SIZE_CLASSES[size]} overflow-y-auto rounded-2xl bg-surface p-0 shadow-2xl backdrop:bg-black/30 backdrop:backdrop-blur-[2px] animate-in fade-in duration-150`}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-on-surface">{title}</h2>
            {headerBadge}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-variant/20 active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {children}
      </div>
    </dialog>
  );
}
