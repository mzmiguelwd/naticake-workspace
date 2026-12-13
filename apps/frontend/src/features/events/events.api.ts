import { jsonRequest, request } from '../../lib/http';
import { EVENTS_PATH } from './events.constants';
import type { CreateEventInput, EventItem, EventStatus, UpdateEventInput } from './events.types';

export const eventsApi = {
  list: (options?: { status?: EventStatus; onlyActive?: boolean }) => {
    const params = new URLSearchParams();
    if (options?.status) params.append('status', options.status);
    if (options?.onlyActive) params.append('onlyActive', 'true');

    const query = params.toString();
    return request<EventItem[]>(query ? `${EVENTS_PATH}?${query}` : EVENTS_PATH);
  },

  getDetail: (id: string) => request<EventItem>(`${EVENTS_PATH}/${encodeURIComponent(id)}`),

  create: (input: CreateEventInput) => request<EventItem>(EVENTS_PATH, jsonRequest('POST', input)),

  update: (id: string, input: UpdateEventInput) =>
    request<EventItem>(`${EVENTS_PATH}/${encodeURIComponent(id)}`, jsonRequest('PATCH', input)),

  updateStatus: (id: string, status: EventStatus) =>
    request<EventItem>(
      `${EVENTS_PATH}/${encodeURIComponent(id)}/status`,
      jsonRequest('PATCH', { status }),
    ),

  remove: (id: string) =>
    request<void>(`${EVENTS_PATH}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
