/** Mirrors apps/backend/src/modules/settings/settings.types.ts. */
export interface BusinessSettings {
  botEnabled: boolean;
  paymentWindowMinutes: number;
  deliveryPolicyText: string;
  /** Accounts and steps the bot sends for transfers; null: the team sends them by hand. */
  transferInstructions: string | null;
  /** What the fortune cookie of the public page says next to its suggestion. */
  fortuneNotes: string[];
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
  >
>;

/** Result of POST /whatsapp-catalog/sync. */
export interface CatalogSyncSummary {
  upserted: number;
  removed: number;
  withoutImage: string[];
}
