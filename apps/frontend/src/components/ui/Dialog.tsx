import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

import { lockBodyScroll } from '../../lib/scroll-lock';
import { UI_MESSAGES } from './ui.messages';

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

    const releaseScroll = lockBodyScroll();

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
      releaseScroll();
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
      className={`m-auto max-h-[calc(100dvh-2rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] ${SIZE_CLASSES[size]} flex-col overflow-hidden rounded-2xl bg-surface p-0 shadow-2xl backdrop:bg-black/30 backdrop:backdrop-blur-[2px] open:flex animate-in fade-in duration-150`}
    >
      {/* Fixed header so title and close action always remain visible */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-surface-variant/20 px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <h2 className="truncate font-display text-lg font-bold text-on-surface">{title}</h2>
          {headerBadge}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={UI_MESSAGES.close}
          className="-mr-1.5 shrink-0 rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-variant/20 active:scale-95"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Independently scrollable body */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">{children}</div>
    </dialog>
  );
}
