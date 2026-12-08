/** Mirrors apps/backend/src/modules/settings/settings.types.ts. */
export interface BusinessSettings {
  botEnabled: boolean;
  paymentLinkTtlMinutes: number;
  deliveryPolicyText: string;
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
  Pick<BusinessSettings, 'botEnabled' | 'paymentLinkTtlMinutes' | 'deliveryPolicyText'>
>;

/** Result of POST /whatsapp-catalog/sync. */
export interface CatalogSyncSummary {
  upserted: number;
  removed: number;
  withoutImage: string[];
}
