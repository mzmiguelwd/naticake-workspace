import { Bot, ChevronRight, Clock, Headset, Receipt } from 'lucide-react';

import { CHATS_MESSAGES } from '../chats.constants';
import type { ChatSession } from '../chats.types';
import {
  authorLabel,
  customerLabel,
  formatChatTime,
  formatPhone,
  messageText,
} from '../chats.utils';

interface ChatListItemProps {
  session: ChatSession;
  isSelected?: boolean;
  onOpen: (sessionId: string) => void;
}

export function ChatListItem({ session, isSelected = false, onOpen }: Readonly<ChatListItemProps>) {
  const isWaiting = session.status === 'HANDOFF';
  const last = session.lastMessage;
  const StatusIcon = isWaiting ? Headset : Bot;

  return (
    <button
      type="button"
      onClick={() => onOpen(session.id)}
      aria-current={isSelected ? 'true' : undefined}
      className={`flex w-full items-center gap-3 rounded-2xl border bg-surface-container-lowest p-4 text-left shadow-sm transition-all hover:shadow-md active:scale-[0.99] ${
        isSelected ? 'border-primary/50 ring-1 ring-primary/40' : 'border-surface-variant/20'
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          isWaiting ? 'bg-amber-100 text-amber-800' : 'bg-primary/10 text-primary'
        }`}
      >
        <StatusIcon className="h-5 w-5" aria-hidden="true" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate font-bold text-on-surface">{customerLabel(session)}</span>
          {last && (
            <span className="shrink-0 text-[11px] text-on-surface-variant">
              {formatChatTime(last.sentAt)}
            </span>
          )}
        </span>
        <span className="block text-xs text-on-surface-variant">
          {formatPhone(session.customerPhone)}
        </span>
        {last && (
          <span className="mt-1 block truncate text-sm text-on-surface-variant">
            <span className="font-semibold">{authorLabel(last)}:</span> {messageText(last)}
          </span>
        )}
        {(session.hasPendingTransfer || (isWaiting && session.handoffAt)) && (
          <span className="mt-1.5 flex flex-wrap gap-1.5">
            {session.hasPendingTransfer && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                <Receipt className="h-3 w-3" aria-hidden="true" />
                {CHATS_MESSAGES.pendingTransfer}
              </span>
            )}
            {isWaiting && session.handoffAt && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {CHATS_MESSAGES.waitingSince} {formatChatTime(session.handoffAt)}
              </span>
            )}
          </span>
        )}
      </span>

      <ChevronRight className="h-4 w-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
    </button>
  );
}
