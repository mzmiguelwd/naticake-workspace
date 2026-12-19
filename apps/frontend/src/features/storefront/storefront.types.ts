/** GET /api/storefront: the public menu, combos and opening hours. */
export interface StorefrontProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  /** false: sold only at the store. */
  availableOnWhatsApp: boolean;
}

export interface StorefrontCategory {
  id: number;
  name: string;
  products: StorefrontProduct[];
}

export interface StorefrontCombo {
  id: string;
  name: string;
  description: string | null;
  discountAmount: number;
}

export interface StorefrontDay {
  date: string;
  weekday: number;
  isOpen: boolean;
  opensAt: string | null;
  closesAt: string | null;
  note: string | null;
}

export interface StorefrontHours {
  isOpenNow: boolean;
  today: StorefrontDay;
  week: StorefrontDay[];
  nextOpening: { date: string; opensAt: string } | null;
}

export interface StorefrontSocial {
  /** As shown on the page, with "@". */
  handle: string;
  url: string;
}

/** Texts, photos, address and social accounts the Admin sets in Settings. */
export interface StorefrontPage {
  heroTitle: string;
  heroTagline: string;
  /** Uploaded hero photos; a null slot is filled with a catalog photo. */
  heroImages: { main: string | null; left: string | null; right: string | null };
  store: { place: string; detail: string | null; city: string; mapsUrl: string };
  /** null: the Admin left the account blank and the page hides it. */
  instagram: StorefrontSocial | null;
  tiktok: StorefrontSocial | null;
}

export type SocialNetwork = 'instagram' | 'tiktok';

/** A photo of the hero collage, main one first. */
export interface HeroPhoto {
  src: string;
  alt: string;
}

export interface StorefrontData {
  categories: StorefrontCategory[];
  combos: StorefrontCombo[];
  hours: StorefrontHours;
  /** What the fortune cookie says next to the product it suggests (Settings). */
  fortuneNotes: string[];
  /** Missing while the API runs an older version: the page falls back to its defaults. */
  page?: StorefrontPage;
}
