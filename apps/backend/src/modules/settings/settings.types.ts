import type { DaySchedule } from '../../shared/time/business-calendar.js';

export interface BusinessSettingsView {
  botEnabled: boolean;
  paymentWindowMinutes: number;
  deliveryPolicyText: string;
  /** Bank accounts and steps for transfers; null: the team sends them by hand. */
  transferInstructions: string | null;
  /** What the fortune cookie of the public page says next to its suggestion. */
  fortuneNotes: string[];
  updatedAt: Date;
}

/** Weekly rule as the API exposes it (HH:mm strings). */
export interface WeeklyHoursView {
  weekday: number;
  isOpen: boolean;
  opensAt: string;
  closesAt: string;
}

export interface HoursExceptionView {
  date: string;
  isOpen: boolean;
  opensAt: string | null;
  closesAt: string | null;
  note: string | null;
}

export interface DayScheduleView extends Omit<DaySchedule, 'opensAtMinute' | 'closesAtMinute'> {
  opensAt: string | null;
  closesAt: string | null;
}

export interface BusinessConfigView {
  settings: BusinessSettingsView;
  weeklyHours: WeeklyHoursView[];
  /** Exceptions from today onward, ordered by date. */
  exceptions: HoursExceptionView[];
  /** Resolved schedule for the next days (what the bot will apply). */
  upcoming: DayScheduleView[];
}
