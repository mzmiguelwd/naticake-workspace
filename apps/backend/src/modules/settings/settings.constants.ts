export const SETTINGS_PATHS = {
  business: '/business',
  weeklyHours: '/business/hours',
  exception: '/business/exceptions/:date',
} as const;

export const SETTINGS_LIMITS = {
  noteMax: 120,
  deliveryPolicyMin: 5,
  deliveryPolicyMax: 300,
  transferInstructionsMin: 10,
  transferInstructionsMax: 500,
  fortuneNotesMax: 12,
  fortuneNoteMin: 3,
  fortuneNoteMax: 80,
  heroTitleMin: 3,
  heroTitleMax: 60,
  heroTaglineMin: 3,
  heroTaglineMax: 80,
  storePlaceMin: 3,
  storePlaceMax: 80,
  storePlaceDetailMax: 120,
  storeCityMin: 3,
  storeCityMax: 80,
  socialHandleMax: 30,
  paymentWindowMin: 10,
  paymentWindowMax: 1440,
  /** Days of resolved schedule returned to the settings screen. */
  upcomingDays: 14,
  /** Exceptions can be planned up to this many days ahead. */
  exceptionMaxDaysAhead: 366,
} as const;

/** Folder of the uploaded public page photos inside the image storage. */
export const PAGE_IMAGES_FOLDER = 'storefront';
export const PAGE_IMAGE_CLEANUP_FAILED = 'Could not remove a public page photo';

/** Singleton row id of business_settings. */
export const BUSINESS_SETTINGS_ID = 1;
