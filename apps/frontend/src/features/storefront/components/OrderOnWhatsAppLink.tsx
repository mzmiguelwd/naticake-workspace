import { MessageCircle } from 'lucide-react';

import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import { whatsappOrderUrl } from '../storefront.utils';

/** The one action of the page: open a chat with the shop on WhatsApp. */
const SIZE = {
  /** The page's call to action: a pressed-label button. */
  regular:
    'h-13 px-7 shadow-[0_5px_0_0_rgba(74,29,26,0.95)] ring-2 ring-berry-ink active:translate-y-1 active:shadow-none',
  /** Inside the dock, which already has the outline. */
  compact: 'h-12 gap-2 whitespace-nowrap px-4 text-[0.95rem] active:scale-95',
} as const;

export function OrderOnWhatsAppLink({
  className = '',
  size = 'regular',
}: Readonly<{ className?: string; size?: keyof typeof SIZE }>) {
  return (
    <a
      href={whatsappOrderUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center rounded-full bg-primary font-bold text-white transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50 ${SIZE[size]} ${className}`}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {M.orderOnWhatsApp}
    </a>
  );
}
