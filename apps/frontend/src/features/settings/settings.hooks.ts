import { useCallback } from 'react';

import { useRequest } from '../../hooks/useRequest';
import { toast } from '../../lib/toast.store';
import { settingsApi } from './settings.api';
import type {
  UpdateBusinessSettingsInput,
  UpsertExceptionInput,
  WeeklyHours,
} from './settings.types';

/**
 * Loads the business configuration. Every mutation reloads it, so the "upcoming days"
 * preview always shows what the bot will apply after the change.
 */
export function useBusinessConfig() {
  const { data, isLoading, error, retry } = useRequest(
    () => settingsApi.getBusiness(),
    [],
    'No se pudo cargar la configuración del negocio.',
  );

  const saveWeeklyHours = useCallback(
    async (days: WeeklyHours[]) => {
      await settingsApi.updateWeeklyHours(days);
      toast.success('Horario semanal guardado.');
      retry();
    },
    [retry],
  );

  const saveException = useCallback(
    async (date: string, input: UpsertExceptionInput) => {
      await settingsApi.upsertException(date, input);
      toast.success('Horario especial guardado.');
      retry();
    },
    [retry],
  );

  const removeException = useCallback(
    async (date: string) => {
      await settingsApi.removeException(date);
      toast.success('Horario especial eliminado.');
      retry();
    },
    [retry],
  );

  const saveSettings = useCallback(
    async (input: UpdateBusinessSettingsInput) => {
      await settingsApi.updateBusiness(input);
      toast.success('Configuración guardada.');
      retry();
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
  };
}
