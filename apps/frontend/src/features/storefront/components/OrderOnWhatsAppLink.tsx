import { MessageCircle } from 'lucide-react';

import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import { whatsappOrderUrl } from '../storefront.utils';

/** The one action of the page: open a chat with the shop on WhatsApp. */
export function OrderOnWhatsAppLink({ className = '' }: Readonly<{ className?: string }>) {
  return (
    <a
      href={whatsappOrderUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex h-13 items-center justify-center gap-2.5 rounded-full bg-primary px-7 text-base font-bold text-white shadow-[0_5px_0_0_rgba(74,29,26,0.95)] ring-2 ring-berry-ink transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50 active:translate-y-1 active:shadow-none ${className}`}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {M.orderOnWhatsApp}
    </a>
  );
}
