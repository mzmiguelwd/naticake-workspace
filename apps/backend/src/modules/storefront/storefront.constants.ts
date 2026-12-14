import { MINUTE_MS } from '../../shared/time/time.constants.js';

export const STOREFRONT_PATHS = { view: '/' } as const;

/** Days of opening hours shown on the public page, today included. */
export const STOREFRONT_DAYS = 7;

/** Browsers and Vercel may reuse the answer briefly: prices and hours change rarely. */
export const STOREFRONT_CACHE_SECONDS = 60;

/** Public page: generous for real visitors, a ceiling for scrapers. */
export const STOREFRONT_RATE_LIMIT = { windowMs: MINUTE_MS, limit: 120 } as const;
