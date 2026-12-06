export const SETTINGS_PATHS = {
  business: '/business',
  weeklyHours: '/business/hours',
  exception: '/business/exceptions/:date',
} as const;

export const SETTINGS_LIMITS = {
  noteMax: 120,
  deliveryPolicyMin: 5,
  deliveryPolicyMax: 300,
  paymentLinkTtlMin: 10,
  paymentLinkTtlMax: 1440,
  /** Days of resolved schedule returned to the settings screen. */
  upcomingDays: 14,
  /** Exceptions can be planned up to this many days ahead. */
  exceptionMaxDaysAhead: 366,
} as const;

/** Singleton row id of business_settings. */
export const BUSINESS_SETTINGS_ID = 1;
