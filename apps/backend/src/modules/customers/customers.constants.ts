export const CUSTOMER_NAME_MAX_LENGTH = 100;
export const CUSTOMERS_PAGE_SIZE = 20;
export const RECENT_ORDERS_LIMIT = 20;
export const SEARCH_MAX_LENGTH = 100;

/** Retries when a writer outside the phone lock wins the race. */
export const IDENTITY_MAX_RETRIES = 2;

/** A search made only of these characters is a phone prefix; anything else is a name. */
export const PHONE_SEARCH_PATTERN = /^[\d\s()+-]+$/;
export const NON_DIGITS = /\D/g;

export const CUSTOMERS_PATHS = {
  search: '/',
  detail: '/:phone',
} as const;
