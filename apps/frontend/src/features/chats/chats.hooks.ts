import { useCallback, useState } from 'react';

import { usePolling } from '../../hooks/usePolling';
import { toApiError } from '../../hooks/useRequest';
import { toast } from '../../lib/toast.store';
import { chatsApi } from './chats.api';
import { CHATS_MESSAGES, CONVERSATION_POLL_MS, INBOX_POLL_MS } from './chats.constants';
import type { ChatConversation, ChatInbox, InboxFilter } from './chats.types';

export function useChatInbox(filter: InboxFilter) {
  const load = useCallback(() => chatsApi.list(filter), [filter]);
  const { data, error, isLoading, refresh } = usePolling<ChatInbox>(
    load,
    INBOX_POLL_MS,
    CHATS_MESSAGES.loadFailed,
  );
  return { sessions: data?.data ?? [], waiting: data?.waiting ?? 0, error, isLoading, refresh };
}

/** Badge of the Chats tab: how many customers are waiting for a person. */
export function useWaitingChats(enabled: boolean) {
  const load = useCallback(() => chatsApi.list('HANDOFF'), []);
  const { data } = usePolling<ChatInbox>(
    enabled ? load : null,
    INBOX_POLL_MS,
    CHATS_MESSAGES.loadFailed,
  );
  return data?.waiting ?? 0;
}

type ChatAction = 'take' | 'reply' | 'release';

export function useConversation(sessionId: string) {
  const load = useCallback(() => chatsApi.get(sessionId), [sessionId]);
  const { data, error, isLoading, refresh } = usePolling<ChatConversation>(
    load,
    CONVERSATION_POLL_MS,
    CHATS_MESSAGES.loadFailed,
  );
  const [busy, setBusy] = useState<ChatAction | null>(null);

  const run = useCallback(
    async (action: ChatAction, call: () => Promise<void>, success?: string): Promise<boolean> => {
      setBusy(action);
      try {
        await call();
        if (success) toast.success(success);
        return true;
      } catch (err) {
        // The backend message says what to do (e.g. call the customer after 24 h).
        toast.error(toApiError(err, CHATS_MESSAGES.actionFailed).message);
        return false;
      } finally {
        setBusy(null);
        void refresh();
      }
    },
    [refresh],
  );

  return {
    conversation: data,
    error,
    isLoading,
    busy,
    take: () => run('take', () => chatsApi.take(sessionId), CHATS_MESSAGES.taken),
    reply: (text: string) => run('reply', () => chatsApi.reply(sessionId, text)),
    release: () => run('release', () => chatsApi.release(sessionId), CHATS_MESSAGES.released),
  };
}
