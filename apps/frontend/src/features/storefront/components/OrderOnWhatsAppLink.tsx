import { MessageCircle } from 'lucide-react';

import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import { whatsappOrderUrl } from '../storefront.utils';

const SIZE = {
  /** The page's call to action: a pressed-label button. */
  regular:
    'h-12 px-6 text-[0.95rem] shadow-[0_4px_0_0_rgba(74,29,26,0.95)] ring-2 ring-berry-ink active:translate-y-1 active:shadow-none md:h-13 md:px-7 md:text-base',
  /** Inside the top bar: small and quiet, with the short label. */
  mini: 'h-9 px-3.5 text-sm ring-[1.5px] ring-berry-ink active:scale-95',
} as const;

/**
 * The one action of the page: open a chat with the shop on WhatsApp. Icon, gap and type are the
 * same in every size, so the button reads the same wherever it appears.
 */
export function OrderOnWhatsAppLink({
  className = '',
  size = 'regular',
  id,
}: Readonly<{ className?: string; size?: keyof typeof SIZE; id?: string }>) {
  return (
    <a
      id={id}
      href={whatsappOrderUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={size === 'mini' ? M.orderOnWhatsApp : undefined}
      className={`inline-flex items-center justify-center ${size === 'mini' ? 'gap-1.5' : 'gap-2.5'} whitespace-nowrap rounded-full bg-primary-container font-bold text-on-primary-container transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50 ${SIZE[size]} ${className}`}
    >
      <MessageCircle
        className={`${size === 'mini' ? 'h-4 w-4' : 'h-5 w-5'} shrink-0`}
        aria-hidden="true"
      />
      {/* The top bar has little room: "Pedir", still announced in full. */}
      {size === 'mini' ? M.orderShort : M.orderOnWhatsApp}
    </a>
  );
}
