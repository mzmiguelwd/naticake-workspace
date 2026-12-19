/** Mirrors apps/backend/src/modules/settings/settings.types.ts. */
export interface BusinessSettings {
  botEnabled: boolean;
  paymentWindowMinutes: number;
  deliveryPolicyText: string;
  /** Accounts and steps the bot sends for transfers; null: the team sends them by hand. */
  transferInstructions: string | null;
  /** What the fortune cookie of the public page says next to its suggestion. */
  fortuneNotes: string[];
  /** Public page hero: headline, tagline and photos (null: a catalog photo takes the slot). */
  heroTitle: string;
  heroTagline: string;
  heroMainImageUrl: string | null;
  heroLeftImageUrl: string | null;
  heroRightImageUrl: string | null;
  /** Where the shop is, as the public page shows it. */
  storePlace: string;
  storePlaceDetail: string | null;
  storeCity: string;
  /** Social usernames without "@"; null hides the link. */
  instagramHandle: string | null;
  tiktokHandle: string | null;
  updatedAt: string;
}

export interface WeeklyHours {
  /** 0 = Sunday ... 6 = Saturday. */
  weekday: number;
  isOpen: boolean;
  opensAt: string;
  closesAt: string;
}

export interface HoursException {
  /** Local date `YYYY-MM-DD`. */
  date: string;
  isOpen: boolean;
  opensAt: string | null;
  closesAt: string | null;
  note: string | null;
}

export interface DaySchedule {
  date: string;
  weekday: number;
  isOpen: boolean;
  opensAt: string | null;
  closesAt: string | null;
  source: 'weekly' | 'exception';
  note: string | null;
}

export interface BusinessConfig {
  settings: BusinessSettings;
  weeklyHours: WeeklyHours[];
  exceptions: HoursException[];
  upcoming: DaySchedule[];
}

export interface UpsertExceptionInput {
  isOpen: boolean;
  opensAt?: string | null;
  closesAt?: string | null;
  note?: string | null;
}

export type UpdateBusinessSettingsInput = Partial<
  Pick<
    BusinessSettings,
    | 'botEnabled'
    | 'paymentWindowMinutes'
    | 'deliveryPolicyText'
    | 'transferInstructions'
    | 'fortuneNotes'
    | 'heroTitle'
    | 'heroTagline'
    | 'storePlace'
    | 'storePlaceDetail'
    | 'storeCity'
    | 'instagramHandle'
    | 'tiktokHandle'
  >
> & {
  /** A new photo as a data URL, or null to go back to a catalog photo. */
  heroMainImage?: string | null;
  heroLeftImage?: string | null;
  heroRightImage?: string | null;
};

/** The three hero photo slots of the public page. */
export type HeroPhotoSlot = 'main' | 'left' | 'right';

/** Result of POST /whatsapp-catalog/sync. */
export interface CatalogSyncSummary {
  upserted: number;
  removed: number;
  withoutImage: string[];
}
