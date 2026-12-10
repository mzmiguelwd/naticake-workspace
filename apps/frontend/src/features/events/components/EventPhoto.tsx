import { Maximize2 } from 'lucide-react';
import { useState } from 'react';

import { ImagePreviewDialog } from '../../../components/ui/ImagePreviewDialog';
import { EVENTS_MESSAGES } from '../events.constants';
import type { EventItem } from '../events.types';

const M = EVENTS_MESSAGES.card;

const VARIANTS = {
  card: { frame: 'h-40', badge: 'bottom-2 right-2 px-2' },
  header: { frame: 'aspect-21/9 max-h-64', badge: 'bottom-2.5 right-2.5 px-2.5' },
} as const;

interface EventPhotoProps {
  event: Pick<EventItem, 'name' | 'imageUrl' | 'status'>;
  variant: keyof typeof VARIANTS;
}

/** The stand photo; a tap opens it full size. A closed event shows it greyed on cards. */
export function EventPhoto({ event, variant }: Readonly<EventPhotoProps>) {
  const [isOpen, setIsOpen] = useState(false);
  if (!event.imageUrl) return null;

  const style = VARIANTS[variant];
  const dimmed = variant === 'card' && event.status !== 'ACTIVE';

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={M.viewPhotoLabel(event.name)}
        className={`group relative block w-full cursor-zoom-in overflow-hidden border-b border-surface-variant/20 bg-surface-variant/20 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${style.frame}`}
      >
        <img
          src={event.imageUrl}
          alt={M.photoAlt(event.name)}
          loading={variant === 'card' ? 'lazy' : undefined}
          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
            dimmed ? 'opacity-75 grayscale' : ''
          }`}
        />
        <span
          aria-hidden="true"
          className={`absolute inline-flex items-center gap-1 rounded-lg bg-surface/85 py-1 text-[11px] font-semibold text-on-surface shadow-sm backdrop-blur-sm transition-colors group-hover:bg-surface ${style.badge}`}
        >
          <Maximize2 className="h-3 w-3" />
          <span>{M.viewPhoto}</span>
        </span>
      </button>

      {isOpen && (
        <ImagePreviewDialog
          src={event.imageUrl}
          alt={M.photoAlt(event.name)}
          title={event.name}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
