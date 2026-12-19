import { MINUTE_MS } from '../../shared/time/time.constants.js';

export const STOREFRONT_PATHS = { view: '/' } as const;

/** Days of opening hours shown on the public page, today included. */
export const STOREFRONT_DAYS = 7;

/** Browsers and Vercel may reuse the answer briefly: prices and hours change rarely. */
export const STOREFRONT_CACHE_SECONDS = 60;

/** Profile links built from the usernames saved in Settings. */
export const SOCIAL_PROFILE_URLS = {
  instagram: (handle: string) => `https://www.instagram.com/${handle}/`,
  tiktok: (handle: string) => `https://www.tiktok.com/@${handle}`,
} as const;

/** Google Maps search for the shop, built from its place and city. */
export const mapsSearchUrl = (query: string): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/** Public page: generous for real visitors, a ceiling for scrapers. */
export const STOREFRONT_RATE_LIMIT = { windowMs: MINUTE_MS, limit: 120 } as const;
