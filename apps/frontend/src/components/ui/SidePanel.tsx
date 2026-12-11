import { X } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import { lockBodyScroll } from '../../lib/scroll-lock';
import { UI_MESSAGES } from './ui.messages';

/** Same breakpoint as Tailwind's `sm`. */
const WIDE_SCREEN_QUERY = '(min-width: 640px)';

type SidePanelProps = {
  title: string;
  /** Desktop width: `md` for details, `lg` for wide work like the checkout. */
  size?: 'md' | 'lg';
  headerBadge?: ReactNode;
  onClose: () => void;
  children: ReactNode;
};

const PANEL_CLASSES = {
  /** Side sheet over the page, with a backdrop. */
  wide: 'fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none max-w-none rounded-l-2xl shadow-2xl backdrop:bg-black/30 backdrop:backdrop-blur-[2px] animate-in slide-in-from-right duration-200',
  /** Like a page: between the top bar and the bottom navigation, which stay usable. */
  phone:
    'fixed inset-x-0 bottom-[var(--app-bottom-nav-height,0px)] top-[calc(4rem+env(safe-area-inset-top))] z-30 m-0 h-auto max-h-none w-full max-w-none animate-in fade-in duration-150',
} as const;

/**
 * Panel for long content with several actions (docs/architecture/ui-patterns.md). On desktop a
 * side sheet; on phones it covers only the content area, like a detail page. It may open a
 * dialog; a dialog never opens a panel.
 */
const WIDE_WIDTH = { md: 'w-[min(36rem,100%)]', lg: 'w-[min(64rem,100%)]' } as const;

export function SidePanel({
  title,
  size = 'md',
  headerBadge,
  onClose,
  children,
}: Readonly<SidePanelProps>) {
  const panelRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  const [isWide] = useState(() => window.matchMedia(WIDE_SCREEN_QUERY).matches);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const releaseScroll = lockBodyScroll();
    // Modal (backdrop, focus trap) only on desktop: on phones the bars stay usable.
    if (!panel.open) {
      if (isWide) panel.showModal();
      else panel.show();
    }

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target === panel) onCloseRef.current();
    };
    panel.addEventListener('click', handleBackdropClick);

    return () => {
      panel.removeEventListener('click', handleBackdropClick);
      if (panel.open) panel.close();
      releaseScroll();
    };
  }, [isWide]);

  return (
    <dialog
      ref={panelRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`flex-col overflow-hidden border-0 bg-surface p-0 text-on-surface open:flex ${isWide ? `${PANEL_CLASSES.wide} ${WIDE_WIDTH[size]}` : PANEL_CLASSES.phone}`}
    >
      <div
        className={`flex shrink-0 items-center justify-between gap-3 border-b border-surface-variant/20 px-5 pb-4 sm:px-6 ${isWide ? 'pt-[max(1rem,env(safe-area-inset-top))]' : 'pt-4'}`}
      >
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

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">{children}</div>
    </dialog>
  );
}
