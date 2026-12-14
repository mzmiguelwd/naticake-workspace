import { MessageCircle } from 'lucide-react';

import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import { whatsappOrderUrl } from '../storefront.utils';

/** The one action of the page: open a chat with the shop, the order bot answers. */
export function OrderOnWhatsAppLink({ className = '' }: Readonly<{ className?: string }>) {
  return (
    <a
      href={whatsappOrderUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex h-13 items-center justify-center gap-2.5 rounded-full bg-tertiary px-7 text-base font-bold text-on-tertiary shadow-lg shadow-berry-ink/25 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-secondary-container active:translate-y-0 ${className}`}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {M.orderOnWhatsApp}
    </a>
  );
}
