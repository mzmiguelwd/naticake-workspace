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
      className={`inline-flex h-13 items-center justify-center gap-2.5 rounded-full bg-primary px-7 text-base font-bold text-white shadow-[0_12px_24px_-12px_rgba(74,29,26,0.75)] ring-4 ring-white/70 transition-transform duration-200 hover:-translate-y-0.5 hover:rotate-[-1.5deg] focus-visible:outline-none focus-visible:ring-primary/40 active:scale-95 ${className}`}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {M.orderOnWhatsApp}
    </a>
  );
}
