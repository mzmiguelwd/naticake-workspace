import { formatCurrency } from '../../utils/currency';
import { STOREFRONT_BUSINESS, STOREFRONT_MESSAGES as M } from './storefront.constants';
import type {
  HeroPhoto,
  SocialNetwork,
  StorefrontCategory,
  StorefrontDay,
  StorefrontHours,
  StorefrontPage,
  StorefrontProduct,
  StorefrontSocial,
} from './storefront.types';

const TIME_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'UTC',
});

/** `"18:00"` → `"6:00 p. m."` (the time is already local; UTC only avoids a second shift). */
export function formatTime(time: string): string {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return TIME_FORMATTER.format(new Date(Date.UTC(2000, 0, 1, hours, minutes)))
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ');
}

/** `"12:00 p. m. – 6:00 p. m."`, or "Cerrado". */
export function formatDayHours(day: StorefrontDay): string {
  if (!day.isOpen || !day.opensAt || !day.closesAt) return M.closed;
  return `${formatTime(day.opensAt)} – ${formatTime(day.closesAt)}`;
}

function daysBetween(fromDate: string, toDate: string): number {
  const from = Date.parse(`${fromDate}T00:00:00Z`);
  const to = Date.parse(`${toDate}T00:00:00Z`);
  return Math.round((to - from) / 86_400_000);
}

/** One sentence for the hero: open until when, or when it opens next. */
export function describeStatus(hours: StorefrontHours): string {
  if (hours.isOpenNow && hours.today.closesAt) {
    return M.status.openUntil(formatTime(hours.today.closesAt));
  }
  const next = hours.nextOpening;
  if (!next) return M.status.closedForNow;

  const time = formatTime(next.opensAt);
  const inDays = daysBetween(hours.today.date, next.date);
  if (inDays === 0) return M.status.opensToday(time);
  if (inDays === 1) return M.status.opensTomorrow(time);

  const day = hours.week.find((candidate) => candidate.date === next.date);
  return day ? M.status.opensOn(M.weekdayName(day.weekday), time) : M.status.closedForNow;
}

/** Opens a chat with the shop, with the first message written. */
export function whatsappOrderUrl(): string {
  const text = encodeURIComponent(STOREFRONT_BUSINESS.whatsappGreeting);
  return `https://wa.me/${STOREFRONT_BUSINESS.whatsappNumber}?text=${text}`;
}

/** `$ 11.000` with a regular space, so the price never breaks into two lines oddly. */
export function formatPrice(amount: number): string {
  return formatCurrency(amount).replace(/\u00a0/g, ' ');
}

/** Anchor of a category section, for the menu navigation. */
export function categoryAnchor(id: number): string {
  return `categoria-${id}`;
}

/** The first products with a photo, for the hero (the menu's own order: categories first). */
export function pickFeatured(categories: StorefrontCategory[], count = 3): StorefrontProduct[] {
  return categories
    .flatMap((category) => category.products)
    .filter((product) => product.imageUrl)
    .slice(0, count);
}

/**
 * The hero collage as [main, left, right]: the photos uploaded in Settings, and catalog photos
 * (in menu order, none repeated) for the slots left empty. null: no photo for that slot.
 */
export function heroPhotos(
  images: StorefrontPage['heroImages'],
  featured: StorefrontProduct[],
): (HeroPhoto | null)[] {
  const catalog = featured.filter((product) => product.imageUrl);
  let next = 0;

  return [images.main, images.left, images.right].map((uploaded) => {
    if (uploaded) return { src: uploaded, alt: M.heroPhotoAlt };
    const product = catalog[next];
    next += 1;
    return product?.imageUrl ? { src: product.imageUrl, alt: product.name } : null;
  });
}

/** The social accounts the page shows, in order; a blank one is left out. */
export function pageSocials(
  page: StorefrontPage,
): ({ network: SocialNetwork } & StorefrontSocial)[] {
  return (['instagram', 'tiktok'] as const).flatMap((network) => {
    const account = page[network];
    return account ? [{ network, ...account }] : [];
  });
}
