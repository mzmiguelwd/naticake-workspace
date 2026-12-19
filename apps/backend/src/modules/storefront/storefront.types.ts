import type { ComboDto } from '../combos/index.js';

/** A product as the public menu shows it: no costs, stock flags or internal dates. */
export interface StorefrontProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  /** false: sold only at the store, not through WhatsApp. */
  availableOnWhatsApp: boolean;
}

export interface StorefrontCategory {
  id: number;
  name: string;
  products: StorefrontProduct[];
}

export type StorefrontCombo = Pick<ComboDto, 'id' | 'name' | 'description' | 'discountAmount'>;

export interface StorefrontDay {
  /** Local date, `YYYY-MM-DD` (America/Bogota). */
  date: string;
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
  isOpen: boolean;
  /** `HH:mm`, null when closed. */
  opensAt: string | null;
  closesAt: string | null;
  /** Reason of a special day (holiday, event), when the Admin wrote one. */
  note: string | null;
}

export interface StorefrontHours {
  isOpenNow: boolean;
  today: StorefrontDay;
  /** Today and the following days. */
  week: StorefrontDay[];
  /** Next time the shop opens, when it is closed now (null if open or nothing in the week). */
  nextOpening: { date: string; opensAt: string } | null;
}

/** What the Admin writes in Settings for the public page (read from the settings module). */
export interface StorefrontPageSettings {
  fortuneNotes: string[];
  heroTitle: string;
  heroTagline: string;
  heroMainImageUrl: string | null;
  heroLeftImageUrl: string | null;
  heroRightImageUrl: string | null;
  storePlace: string;
  storePlaceDetail: string | null;
  storeCity: string;
  instagramHandle: string | null;
  tiktokHandle: string | null;
}

export interface StorefrontSocial {
  /** As shown on the page, with "@". */
  handle: string;
  url: string;
}

export interface StorefrontPage {
  heroTitle: string;
  heroTagline: string;
  /** Uploaded hero photos; the page fills a null slot with a catalog photo. */
  heroImages: { main: string | null; left: string | null; right: string | null };
  store: { place: string; detail: string | null; city: string; mapsUrl: string };
  /** null when the Admin left the account blank: the page hides the link. */
  instagram: StorefrontSocial | null;
  tiktok: StorefrontSocial | null;
}

export interface StorefrontView {
  categories: StorefrontCategory[];
  combos: StorefrontCombo[];
  hours: StorefrontHours;
  /** What the fortune cookie says next to the product it suggests. */
  fortuneNotes: string[];
  /** Texts, photos, address and social accounts set in Settings. */
  page: StorefrontPage;
}
