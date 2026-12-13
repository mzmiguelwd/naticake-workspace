import { jsonRequest, request, requestBlob } from '../../lib/http';
import { CHATS_PATH } from './chats.constants';
import type { ChatConversation, ChatInbox, InboxFilter } from './chats.types';

const sessionPath = (id: string) => `${CHATS_PATH}/${encodeURIComponent(id)}`;

export const chatsApi = {
  list: (status: InboxFilter) => request<ChatInbox>(`${CHATS_PATH}?status=${status}`),

  get: (id: string) => request<ChatConversation>(sessionPath(id)),

  take: (id: string) => request<void>(`${sessionPath(id)}/take`, { method: 'POST' }),

  reply: (id: string, text: string) =>
    request<void>(`${sessionPath(id)}/messages`, jsonRequest('POST', { text })),

  release: (id: string) => request<void>(`${sessionPath(id)}/release`, { method: 'POST' }),

  /** A photo or PDF the customer sent, fetched from WhatsApp (the app keeps no copy). */
  media: (id: string, messageId: string) =>
    requestBlob(`${sessionPath(id)}/messages/${encodeURIComponent(messageId)}/media`),
};
