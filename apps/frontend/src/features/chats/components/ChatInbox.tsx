import { useState } from 'react';
import { Bot, Headset } from 'lucide-react';

import { FilterPills } from '../../../components/ui/FilterPills';
import { EmptyState } from '../../../components/ui/states/EmptyState';
import { ErrorState } from '../../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../../components/ui/states/ListSkeleton';
import { CHATS_MESSAGES } from '../chats.constants';
import { useChatInbox } from '../chats.hooks';
import type { InboxFilter } from '../chats.types';
import { ChatListItem } from './ChatListItem';

interface ChatInboxProps {
  /** The open conversation, highlighted in the list on desktop. */
  selectedId?: string | null;
  onOpen: (sessionId: string) => void;
}

/** The list: conversations waiting for a person, or the ones with the assistant. */
export function ChatInbox({ selectedId = null, onOpen }: Readonly<ChatInboxProps>) {
  const [filter, setFilter] = useState<InboxFilter>('HANDOFF');
  const { sessions, waiting, error, isLoading, refresh } = useChatInbox(filter);
  const isWaitingFilter = filter === 'HANDOFF';

  function renderList() {
    if (isLoading && sessions.length === 0)
      return <ListSkeleton variant="row" rows={4} label="Cargando chats" />;
    if (error && sessions.length === 0) {
      return <ErrorState message={error} onRetry={() => void refresh()} />;
    }
    if (sessions.length === 0) {
      return (
        <EmptyState
          icon={isWaitingFilter ? Headset : Bot}
          title={isWaitingFilter ? CHATS_MESSAGES.emptyWaitingTitle : CHATS_MESSAGES.emptyBotTitle}
          description={
            isWaitingFilter
              ? CHATS_MESSAGES.emptyWaitingDescription
              : CHATS_MESSAGES.emptyBotDescription
          }
        />
      );
    }
    return (
      <div className="flex flex-col gap-2.5">
        {sessions.map((session) => (
          <ChatListItem
            key={session.id}
            session={session}
            isSelected={session.id === selectedId}
            onOpen={onOpen}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <FilterPills
        value={filter}
        onChange={setFilter}
        ariaLabel={CHATS_MESSAGES.filterLabel}
        options={[
          { value: 'HANDOFF', label: `${CHATS_MESSAGES.waitingFilter} (${waiting})` },
          { value: 'ACTIVE', label: CHATS_MESSAGES.botFilter },
        ]}
      />
      {renderList()}
    </div>
  );
}
