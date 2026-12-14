import { jsonRequest, request } from '../../lib/http';
import { PUSH_PATH } from './notifications.constants';

export const notificationsApi = {
  getConfig: () => request<{ publicKey: string | null }>(`${PUSH_PATH}/config`),

  subscribe: (subscription: PushSubscriptionJSON) =>
    request<void>(`${PUSH_PATH}/subscriptions`, jsonRequest('POST', subscription)),

  unsubscribe: (endpoint: string) =>
    request<void>(`${PUSH_PATH}/subscriptions`, jsonRequest('DELETE', { endpoint })),
};
