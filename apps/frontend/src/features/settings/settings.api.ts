import { jsonRequest, request } from '../../lib/http';
import type {
  BusinessConfig,
  CatalogSyncSummary,
  BusinessSettings,
  HoursException,
  UpdateBusinessSettingsInput,
  UpsertExceptionInput,
  WeeklyHours,
} from './settings.types';

const BUSINESS_PATH = '/settings/business';

export const settingsApi = {
  getBusiness: () => request<BusinessConfig>(BUSINESS_PATH),

  updateBusiness: (input: UpdateBusinessSettingsInput) =>
    request<BusinessSettings>(BUSINESS_PATH, jsonRequest('PATCH', input)),

  updateWeeklyHours: (days: WeeklyHours[]) =>
    request<WeeklyHours[]>(`${BUSINESS_PATH}/hours`, jsonRequest('PUT', { days })),

  upsertException: (date: string, input: UpsertExceptionInput) =>
    request<HoursException>(
      `${BUSINESS_PATH}/exceptions/${encodeURIComponent(date)}`,
      jsonRequest('PUT', input),
    ),

  syncWhatsAppCatalog: () =>
    request<CatalogSyncSummary>('/whatsapp-catalog/sync', { method: 'POST' }),

  removeException: (date: string) =>
    request<void>(`${BUSINESS_PATH}/exceptions/${encodeURIComponent(date)}`, { method: 'DELETE' }),
};
