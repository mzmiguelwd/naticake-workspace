import { useCallback } from 'react';

import { useRequest } from '../../hooks/useRequest';
import { toast } from '../../lib/toast.store';
import { settingsApi } from './settings.api';
import type {
  UpdateBusinessSettingsInput,
  UpsertExceptionInput,
  WeeklyHours,
} from './settings.types';
import { SETTINGS_MESSAGES } from './settings.constants';

/**
 * Loads the business configuration. Every mutation reloads it, so the "upcoming days"
 * preview always shows what the bot will apply after the change.
 */
export function useBusinessConfig() {
  const { data, isLoading, error, retry } = useRequest(
    () => settingsApi.getBusiness(),
    [],
    SETTINGS_MESSAGES.loadFailed,
  );

  const saveWeeklyHours = useCallback(
    async (days: WeeklyHours[]) => {
      await settingsApi.updateWeeklyHours(days);
      toast.success(SETTINGS_MESSAGES.toasts.weeklySaved);
      retry();
    },
    [retry],
  );

  const saveException = useCallback(
    async (date: string, input: UpsertExceptionInput) => {
      await settingsApi.upsertException(date, input);
      toast.success(SETTINGS_MESSAGES.toasts.exceptionSaved);
      retry();
    },
    [retry],
  );

  const removeException = useCallback(
    async (date: string) => {
      await settingsApi.removeException(date);
      toast.success(SETTINGS_MESSAGES.toasts.exceptionRemoved);
      retry();
    },
    [retry],
  );

  const saveSettings = useCallback(
    async (input: UpdateBusinessSettingsInput) => {
      await settingsApi.updateBusiness(input);
      toast.success(SETTINGS_MESSAGES.toasts.settingsSaved);
      retry();
    },
    [retry],
  );

  /** Sends the requests one after another (one photo each), then reloads once. */
  const savePageSettings = useCallback(
    async (requests: UpdateBusinessSettingsInput[]) => {
      try {
        for (const input of requests) await settingsApi.updateBusiness(input);
        toast.success(SETTINGS_MESSAGES.toasts.pageSaved);
      } finally {
        // A request that failed midway still leaves the earlier ones saved: show them.
        retry();
      }
    },
    [retry],
  );

  return {
    config: data,
    isLoading,
    error,
    retry,
    saveWeeklyHours,
    saveException,
    removeException,
    saveSettings,
    savePageSettings,
  };
}
