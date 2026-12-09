import { X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';

type SidePanelProps = {
  title: string;
  headerBadge?: ReactNode;
  onClose: () => void;
  children: ReactNode;
};

/**
 * Panel for long content with several actions (docs/architecture/ui-patterns.md): a side sheet
 * on desktop, full screen on phones. It may open a dialog; a dialog never opens a panel.
 */
export function SidePanel({ title, headerBadge, onClose, children }: Readonly<SidePanelProps>) {
  const panelRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!panel.open) panel.showModal();

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target === panel) onCloseRef.current();
    };
    panel.addEventListener('click', handleBackdropClick);

    return () => {
      panel.removeEventListener('click', handleBackdropClick);
      if (panel.open) panel.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={panelRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-none flex-col overflow-hidden bg-surface p-0 shadow-2xl backdrop:bg-black/30 backdrop:backdrop-blur-[2px] open:flex sm:w-[min(36rem,100%)] sm:rounded-l-2xl animate-in slide-in-from-right duration-200"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-surface-variant/20 px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <h2 className="truncate font-display text-lg font-bold text-on-surface">{title}</h2>
          {headerBadge}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="-mr-1.5 shrink-0 rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-variant/20 active:scale-95"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
        {children}
      </div>
    </dialog>
  );
}
