import { MessageCircle } from 'lucide-react';

import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import { whatsappOrderUrl } from '../storefront.utils';

/**
 * The one action of the page: open a chat with the shop on WhatsApp. A pressed-label button in
 * the brand pink, the same wherever it appears (hero, menu, fortune cookie).
 */
export function OrderOnWhatsAppLink({ className = '' }: Readonly<{ className?: string }>) {
  return (
    <a
      href={whatsappOrderUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex h-12 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-primary-container px-6 text-[0.95rem] font-bold text-on-primary-container shadow-[0_4px_0_0_rgba(74,29,26,0.95)] ring-2 ring-berry-ink transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50 active:translate-y-1 active:shadow-none md:h-13 md:px-7 md:text-base ${className}`}
    >
      <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
      {M.orderOnWhatsApp}
    </a>
  );
}
