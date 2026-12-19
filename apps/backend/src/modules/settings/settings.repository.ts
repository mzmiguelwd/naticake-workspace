import { prisma } from '../../shared/db/prisma.js';
import { isRecordNotFound } from '../../shared/db/prisma-errors.js';
import type { HoursExceptionRule, WeeklyHoursRule } from '../../shared/time/business-calendar.js';
import { BUSINESS_SETTINGS_ID } from './settings.constants.js';
import type { BusinessSettingsView } from './settings.types.js';

export interface SettingsChanges {
  botEnabled?: boolean;
  paymentWindowMinutes?: number;
  deliveryPolicyText?: string;
  transferInstructions?: string | null;
  fortuneNotes?: string[];
  heroTitle?: string;
  heroTagline?: string;
  heroMainImageUrl?: string | null;
  heroLeftImageUrl?: string | null;
  heroRightImageUrl?: string | null;
  storePlace?: string;
  storePlaceDetail?: string | null;
  storeCity?: string;
  instagramHandle?: string | null;
  tiktokHandle?: string | null;
}

/** DATE columns come back as UTC midnight: the ISO prefix is the local calendar date. */
const toLocalDate = (value: Date): string => value.toISOString().slice(0, 10);
const fromLocalDate = (date: string): Date => new Date(`${date}T00:00:00.000Z`);

const settingsSelect = {
  botEnabled: true,
  paymentWindowMinutes: true,
  deliveryPolicyText: true,
  transferInstructions: true,
  fortuneNotes: true,
  heroTitle: true,
  heroTagline: true,
  heroMainImageUrl: true,
  heroLeftImageUrl: true,
  heroRightImageUrl: true,
  storePlace: true,
  storePlaceDetail: true,
  storeCity: true,
  instagramHandle: true,
  tiktokHandle: true,
  updatedAt: true,
} as const;

const exceptionSelect = {
  date: true,
  isOpen: true,
  opensAtMinute: true,
  closesAtMinute: true,
  note: true,
} as const;

function toExceptionRule(row: {
  date: Date;
  isOpen: boolean;
  opensAtMinute: number | null;
  closesAtMinute: number | null;
  note: string | null;
}): HoursExceptionRule {
  return { ...row, date: toLocalDate(row.date) };
}

export const settingsRepository = {
  /** The migration seeds the row; the upsert keeps a wiped database working. */
  async getSettings(): Promise<BusinessSettingsView> {
    return prisma.businessSettings.upsert({
      where: { id: BUSINESS_SETTINGS_ID },
      create: { id: BUSINESS_SETTINGS_ID },
      update: {},
      select: settingsSelect,
    });
  },

  async updateSettings(
    changes: SettingsChanges,
    updatedById: string,
  ): Promise<BusinessSettingsView> {
    return prisma.businessSettings.upsert({
      where: { id: BUSINESS_SETTINGS_ID },
      create: { id: BUSINESS_SETTINGS_ID, ...changes, updatedById },
      update: { ...changes, updatedById },
      select: settingsSelect,
    });
  },

  async getWeeklyHours(): Promise<WeeklyHoursRule[]> {
    return prisma.businessHours.findMany({ orderBy: { weekday: 'asc' } });
  },

  async replaceWeeklyHours(days: WeeklyHoursRule[]): Promise<WeeklyHoursRule[]> {
    await prisma.$transaction(
      days.map((day) =>
        prisma.businessHours.upsert({
          where: { weekday: day.weekday },
          create: day,
          update: day,
        }),
      ),
    );

    return prisma.businessHours.findMany({ orderBy: { weekday: 'asc' } });
  },

  /** Exceptions whose date is between `fromDate` and `toDate` (inclusive, local dates). */
  async getExceptions(fromDate: string, toDate?: string): Promise<HoursExceptionRule[]> {
    const rows = await prisma.businessHoursException.findMany({
      where: {
        date: { gte: fromLocalDate(fromDate), ...(toDate ? { lte: fromLocalDate(toDate) } : {}) },
      },
      orderBy: { date: 'asc' },
      select: exceptionSelect,
    });

    return rows.map(toExceptionRule);
  },

  async upsertException(rule: HoursExceptionRule): Promise<HoursExceptionRule> {
    const data = {
      isOpen: rule.isOpen,
      opensAtMinute: rule.opensAtMinute,
      closesAtMinute: rule.closesAtMinute,
      note: rule.note,
    };

    const row = await prisma.businessHoursException.upsert({
      where: { date: fromLocalDate(rule.date) },
      create: { date: fromLocalDate(rule.date), ...data },
      update: data,
      select: exceptionSelect,
    });

    return toExceptionRule(row);
  },

  /** Returns false when there was no exception for that date. */
  async deleteException(date: string): Promise<boolean> {
    try {
      await prisma.businessHoursException.delete({ where: { date: fromLocalDate(date) } });
      return true;
    } catch (error) {
      if (isRecordNotFound(error)) return false;
      throw error;
    }
  },
};

export type SettingsRepository = typeof settingsRepository;
