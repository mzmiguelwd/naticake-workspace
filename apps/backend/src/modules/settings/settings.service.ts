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
import { SETTINGS_LIMITS } from './settings.constants.js';
import { settingsErrors } from './settings.errors.js';
import type { SettingsRepository } from './settings.repository.js';
import type {
  UpdateBusinessSettingsInput,
  UpdateWeeklyHoursInput,
  UpsertExceptionInput,
} from './settings.schemas.js';
import type {
  BusinessConfigView,
  DayScheduleView,
  HoursExceptionView,
  WeeklyHoursView,
} from './settings.types.js';

/** How far ahead the bot needs exceptions to validate a requested date. */
const BOT_SCHEDULE_DAYS = 31;

export interface SettingsServiceDependencies {
  /** Injectable clock for tests. */
  now?: () => Date;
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
  { now = () => new Date() }: SettingsServiceDependencies = {},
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

    updateSettings(input: UpdateBusinessSettingsInput, userId: string) {
      return repository.updateSettings(input, userId);
    },
  };
}

export type SettingsService = ReturnType<typeof createSettingsService>;
