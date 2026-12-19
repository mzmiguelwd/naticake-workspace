import {
  addDaysToLocalDate,
  type BusinessSchedule,
  type DaySchedule,
  getLocalParts,
  type HoursExceptionRule,
  minuteToTime,
  timeToMinute,
  upcomingDays,
  type WeeklyHoursRule,
} from '../../shared/time/business-calendar.js';
import {
  createImageLifecycle,
  type ImageLifecycle,
  unconfiguredImageStorage,
} from '../catalog/index.js';
import { PAGE_IMAGE_CLEANUP_FAILED, SETTINGS_LIMITS } from './settings.constants.js';
import { settingsErrors } from './settings.errors.js';
import type { SettingsChanges, SettingsRepository } from './settings.repository.js';
import type {
  UpdateBusinessSettingsInput,
  UpdateWeeklyHoursInput,
  UpsertExceptionInput,
} from './settings.schemas.js';
import type {
  BusinessConfigView,
  BusinessSettingsView,
  DayScheduleView,
  HoursExceptionView,
  WeeklyHoursView,
} from './settings.types.js';

/** How far ahead the bot needs exceptions to validate a requested date. */
const BOT_SCHEDULE_DAYS = 31;

/** The hero photo inputs and the column each one is saved in. */
const PAGE_IMAGE_COLUMNS = {
  heroMainImage: 'heroMainImageUrl',
  heroLeftImage: 'heroLeftImageUrl',
  heroRightImage: 'heroRightImageUrl',
} as const;

type PageImageInput = keyof typeof PAGE_IMAGE_COLUMNS;
type PageImageColumn = (typeof PAGE_IMAGE_COLUMNS)[PageImageInput];

const PAGE_IMAGE_INPUTS = Object.keys(PAGE_IMAGE_COLUMNS) as PageImageInput[];

/** Without storage (bot, storefront, tests) photo uploads fail and removals are ignored. */
const readOnlyImages = createImageLifecycle(unconfiguredImageStorage, {
  cleanupFailedMessage: PAGE_IMAGE_CLEANUP_FAILED,
});

export interface SettingsServiceDependencies {
  /** Injectable clock for tests. */
  now?: () => Date;
  /** Stores the public page photos (built in settings.module.ts, so the service stays I/O free). */
  images?: ImageLifecycle;
}

const toWeeklyView = (rule: WeeklyHoursRule): WeeklyHoursView => ({
  weekday: rule.weekday,
  isOpen: rule.isOpen,
  opensAt: minuteToTime(rule.opensAtMinute),
  closesAt: minuteToTime(rule.closesAtMinute),
});

const toExceptionView = (rule: HoursExceptionRule): HoursExceptionView => ({
  date: rule.date,
  isOpen: rule.isOpen,
  opensAt: rule.opensAtMinute === null ? null : minuteToTime(rule.opensAtMinute),
  closesAt: rule.closesAtMinute === null ? null : minuteToTime(rule.closesAtMinute),
  note: rule.note,
});

const toDayView = ({ opensAtMinute, closesAtMinute, ...day }: DaySchedule): DayScheduleView => ({
  ...day,
  opensAt: opensAtMinute === null ? null : minuteToTime(opensAtMinute),
  closesAt: closesAtMinute === null ? null : minuteToTime(closesAtMinute),
});

export function createSettingsService(
  repository: SettingsRepository,
  { now = () => new Date(), images = readOnlyImages }: SettingsServiceDependencies = {},
) {
  const today = () => getLocalParts(now()).date;

  return {
    /** Everything the settings screen needs in one call. */
    async getBusinessConfig(): Promise<BusinessConfigView> {
      const fromDate = today();
      const [settings, weekly, exceptions] = await Promise.all([
        repository.getSettings(),
        repository.getWeeklyHours(),
        repository.getExceptions(fromDate),
      ]);

      return {
        settings,
        weeklyHours: weekly.map(toWeeklyView),
        exceptions: exceptions.map(toExceptionView),
        upcoming: upcomingDays(fromDate, SETTINGS_LIMITS.upcomingDays, { weekly, exceptions }).map(
          toDayView,
        ),
      };
    },

    /** Schedule used by the bot to validate and propose order times. */
    async getSchedule(): Promise<BusinessSchedule> {
      const fromDate = today();
      const [weekly, exceptions] = await Promise.all([
        repository.getWeeklyHours(),
        repository.getExceptions(fromDate, addDaysToLocalDate(fromDate, BOT_SCHEDULE_DAYS)),
      ]);

      return { weekly, exceptions };
    },

    getSettings() {
      return repository.getSettings();
    },

    async updateWeeklyHours({ days }: UpdateWeeklyHoursInput): Promise<WeeklyHoursView[]> {
      const rules = days
        .map((day) => ({
          weekday: day.weekday,
          isOpen: day.isOpen,
          opensAtMinute: timeToMinute(day.opensAt),
          closesAtMinute: timeToMinute(day.closesAt),
        }))
        .sort((a, b) => a.weekday - b.weekday);

      const saved = await repository.replaceWeeklyHours(rules);
      return saved.map(toWeeklyView);
    },

    async upsertException(date: string, input: UpsertExceptionInput): Promise<HoursExceptionView> {
      const todayDate = today();
      if (date < todayDate) throw settingsErrors.exceptionInPast();
      if (date > addDaysToLocalDate(todayDate, SETTINGS_LIMITS.exceptionMaxDaysAhead)) {
        throw settingsErrors.exceptionTooFar();
      }

      const saved = await repository.upsertException({
        date,
        isOpen: input.isOpen,
        opensAtMinute: input.isOpen && input.opensAt ? timeToMinute(input.opensAt) : null,
        closesAtMinute: input.isOpen && input.closesAt ? timeToMinute(input.closesAt) : null,
        note: input.note?.trim() ? input.note.trim() : null,
      });

      return toExceptionView(saved);
    },

    async removeException(date: string): Promise<void> {
      const deleted = await repository.deleteException(date);
      if (!deleted) throw settingsErrors.exceptionNotFound();
    },

    /**
     * Saves the changes. New hero photos are stored first; once the row is saved, the photos
     * they replaced are removed, and if saving fails the new files are discarded.
     */
    async updateSettings(
      input: UpdateBusinessSettingsInput,
      userId: string,
    ): Promise<BusinessSettingsView> {
      const { heroMainImage, heroLeftImage, heroRightImage, ...fields } = input;
      const imageInputs = { heroMainImage, heroLeftImage, heroRightImage };
      const sent = PAGE_IMAGE_INPUTS.filter((key) => imageInputs[key] !== undefined);
      if (sent.length === 0) return repository.updateSettings(fields, userId);

      const previous = await repository.getSettings();
      const stored = new Map<PageImageColumn, Awaited<ReturnType<ImageLifecycle['store']>>>();
      try {
        for (const key of sent) {
          stored.set(PAGE_IMAGE_COLUMNS[key], await images.store(imageInputs[key] ?? null));
        }

        const changes: SettingsChanges = { ...fields };
        for (const [column, image] of stored) changes[column] = image.url;
        const saved = await repository.updateSettings(changes, userId);

        for (const [column, image] of stored) {
          if (previous[column] !== image.url) await images.remove(previous[column]);
        }
        return saved;
      } catch (error) {
        await Promise.all([...stored.values()].map((image) => images.discard(image)));
        throw error;
      }
    },
  };
}

export type SettingsService = ReturnType<typeof createSettingsService>;
