export const CATEGORY_NAME_MAX_LENGTH = 60;
export const PRODUCT_NAME_MAX_LENGTH = 120;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 500;
export const PRODUCT_IMAGE_URL_MAX_LENGTH = 2_048;

export const PREP_TIME_MIN_MINUTES = 1;
export const PREP_TIME_MAX_MINUTES = 480;
export const DEFAULT_PREP_TIME_MINUTES = 40;

export const PRICE_MAX_DECIMALS = 2;
/** Largest value the Decimal(12, 2) column can hold. */
export const PRODUCT_MAX_PRICE = 9_999_999_999.99;

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const IMAGE_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;
export type ImageMimeType = keyof typeof IMAGE_EXTENSIONS;

/** Express mounts the local images here; the proxy exposes them under /api. */
export const UPLOADS_ROUTE = '/uploads';
export const UPLOADS_PUBLIC_PREFIX = `/api${UPLOADS_ROUTE}`;
export const UPLOADS_MAX_AGE = '1y';

export const SUPABASE_PRODUCTS_FOLDER = 'products';

export const INT32_MAX = 2_147_483_647;
export const SORT_ORDER_MIN = -INT32_MAX;
export const SORT_ORDER_MAX = INT32_MAX;
export const DEFAULT_SORT_ORDER = 0;

export const CATALOG_PATHS = {
  categories: '/categories',
  products: '/products',
  menu: '/menu',
} as const;

/** Product writes may carry a base64 image, so they get a larger body limit. */
export const PRODUCT_MUTATION_PATH = /^\/products(?:\/[^/]*)?$/;

export const SUPABASE_REQUEST_TIMEOUT_MS = 10_000;
