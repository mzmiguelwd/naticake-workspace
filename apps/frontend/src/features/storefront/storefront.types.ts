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

export interface StorefrontData {
  categories: StorefrontCategory[];
  combos: StorefrontCombo[];
  hours: StorefrontHours;
  /** What the fortune cookie says next to the product it suggests (Settings). */
  fortuneNotes: string[];
}
