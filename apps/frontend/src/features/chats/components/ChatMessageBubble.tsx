import { Bot, Eye, Headset, Paperclip } from 'lucide-react';

import { CHATS_MESSAGES } from '../chats.constants';
import type { ChatMessage } from '../chats.types';
import { authorLabel, formatBubbleTime } from '../chats.utils';
import { MessageContent } from './MessageContent';

const BUBBLE_CLASSES: Record<ChatMessage['author'], string> = {
  customer:
    'rounded-bl-md bg-surface-container-lowest text-on-surface ring-1 ring-surface-variant/30',
  bot: 'rounded-br-md bg-primary/10 text-on-surface',
  staff: 'rounded-br-md bg-primary text-on-primary',
};

interface ChatMessageBubbleProps {
  message: ChatMessage;
  showAuthor: boolean;
  /** Opens a file the customer sent (fetched from WhatsApp on demand). */
  onOpenFile: (message: ChatMessage) => void;
}

/** One message; a customer's photo or PDF can be opened without leaving the chat. */
export function ChatMessageBubble({
  message,
  showAuthor,
  onOpenFile,
}: Readonly<ChatMessageBubbleProps>) {
  const fromCustomer = message.author === 'customer';
  const isStaff = message.author === 'staff';

  return (
    <li
      className={`flex flex-col ${fromCustomer ? 'items-start' : 'items-end'} ${showAuthor ? 'mt-3' : 'mt-1'}`}
    >
      {showAuthor && (
        <span className="mb-1 inline-flex items-center gap-1 px-2 text-[11px] font-semibold text-on-surface-variant">
          {message.author === 'bot' && <Bot className="h-3 w-3" aria-hidden="true" />}
          {isStaff && <Headset className="h-3 w-3" aria-hidden="true" />}
          {authorLabel(message)}
        </span>
      )}
      <div
        className={`max-w-[85%] rounded-2xl px-3.5 pb-1.5 pt-2 text-[15px] leading-snug shadow-sm sm:max-w-[75%] ${BUBBLE_CLASSES[message.author]}`}
      >
        {message.mediaType ? (
          <div className="flex flex-col items-start gap-2">
            <p className="inline-flex items-center gap-1.5 font-medium">
              <Paperclip className="h-4 w-4" aria-hidden="true" />
              {CHATS_MESSAGES.attachment(message.mediaType)}
            </p>
            {fromCustomer && (
              <button
                type="button"
                onClick={() => onOpenFile(message)}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary/15 active:scale-95"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {CHATS_MESSAGES.viewAttachment(message.mediaType)}
              </button>
            )}
          </div>
        ) : (
          <MessageContent text={message.text} inverted={isStaff} />
        )}
        <time
          dateTime={message.sentAt}
          className={`mt-1 block text-right text-[10px] ${isStaff ? 'text-on-primary/75' : 'text-on-surface-variant'}`}
        >
          {formatBubbleTime(message.sentAt)}
        </time>
      </div>
    </li>
  );
}
