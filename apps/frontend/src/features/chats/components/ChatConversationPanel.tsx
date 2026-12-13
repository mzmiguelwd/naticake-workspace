import { type FormEvent, Fragment, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bot, Headset, Phone, SendHorizontal } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { RemoteFileDialog } from '../../../components/ui/RemoteFileDialog';
import { ErrorState } from '../../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../../components/ui/states/ListSkeleton';
import { useCan } from '../../auth/auth.store';
import { ChatTransfersPanel } from '../../transfer-payments/components/ChatTransfersPanel';
import { TRANSFER_VERIFY_PERMISSION } from '../../transfer-payments/transfer-payments.constants';
import { chatsApi } from '../chats.api';
import { CHATS_ACT_PERMISSION, CHATS_MESSAGES, REPLY_MAX_LENGTH } from '../chats.constants';
import { useConversation } from '../chats.hooks';
import type { ChatMessage } from '../chats.types';
import { chatDayKey, customerLabel, formatDayLabel, formatPhone } from '../chats.utils';
import { ChatMessageBubble } from './ChatMessageBubble';

/**
 * Phones: a panel over the content area, between the top bar and the bottom navigation (like the
 * order detail), edge to edge. Desktop: a card next to the list.
 */
const CONVERSATION_FRAME =
  'fixed inset-x-0 bottom-[var(--app-bottom-nav-height,0px)] top-[calc(4rem+env(safe-area-inset-top))] z-30 flex flex-col overflow-hidden bg-surface-container-low lg:static lg:h-[calc(100dvh-8rem)] lg:min-h-[24rem] lg:rounded-3xl lg:border lg:border-surface-variant/25 lg:shadow-sm';

/** Grows with the text up to about five lines, then scrolls. */
const COMPOSER_MAX_HEIGHT_PX = 128;

interface ChatConversationPanelProps {
  sessionId: string;
  onBack: () => void;
}

export function ChatConversationPanel({ sessionId, onBack }: Readonly<ChatConversationPanelProps>) {
  const canAct = useCan(CHATS_ACT_PERMISSION);
  const canVerifyTransfers = useCan(TRANSFER_VERIFY_PERMISSION);
  const [openFile, setOpenFile] = useState<ChatMessage | null>(null);
  const { conversation, error, isLoading, busy, take, reply, release } = useConversation(sessionId);
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLOListElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const messageCount = conversation?.messages.length ?? 0;

  // New messages scroll the conversation (not the page) to the bottom.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messageCount]);

  function resizeComposer() {
    const textarea = composerRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, COMPOSER_MAX_HEIGHT_PX)}px`;
  }

  if (isLoading && !conversation)
    return <ListSkeleton variant="chat" label={CHATS_MESSAGES.loadingConversation} />;
  if (!conversation) {
    return <ErrorState message={error ?? CHATS_MESSAGES.conversationFailed} onRetry={onBack} />;
  }

  const { session, messages } = conversation;
  const isWithStaff = session.status === 'HANDOFF';
  const canWrite = canAct && session.canReply;
  const name = customerLabel(session);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    if (await reply(text)) {
      setDraft('');
      requestAnimationFrame(resizeComposer);
    }
  }

  return (
    <section aria-label={name} className={CONVERSATION_FRAME}>
      {/* Header: who, how to call, who is answering and the one action that matters */}
      <header className="flex items-center gap-2.5 border-b border-surface-variant/20 bg-surface-container-lowest px-2.5 py-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label={CHATS_MESSAGES.back}
          className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-low active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-base font-bold text-primary"
        >
          {name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold leading-tight text-on-surface">{name}</p>
          <p className="flex items-center gap-1.5 text-xs text-on-surface-variant">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${isWithStaff ? 'bg-amber-500' : 'bg-primary'}`}
              aria-hidden="true"
            />
            <span className="truncate">
              {isWithStaff ? CHATS_MESSAGES.withStaff : CHATS_MESSAGES.withBot}
            </span>
          </p>
        </div>
        <a
          href={`tel:+${session.customerPhone}`}
          aria-label={CHATS_MESSAGES.call(formatPhone(session.customerPhone))}
          title={formatPhone(session.customerPhone)}
          className="rounded-full p-2.5 text-primary transition-colors hover:bg-primary/10 active:scale-95"
        >
          <Phone className="h-5 w-5" aria-hidden="true" />
        </a>
        {canAct &&
          (isWithStaff ? (
            <Button
              size="sm"
              variant="secondary"
              icon={Bot}
              isLoading={busy === 'release'}
              loadingText={CHATS_MESSAGES.releasing}
              disabled={busy !== null}
              onClick={() => void release()}
            >
              <span className="hidden sm:inline">{CHATS_MESSAGES.release}</span>
              <span className="sm:hidden">{CHATS_MESSAGES.releaseShort}</span>
            </Button>
          ) : (
            <Button
              size="sm"
              variant="soft"
              icon={Headset}
              isLoading={busy === 'take'}
              loadingText={CHATS_MESSAGES.taking}
              disabled={busy !== null}
              onClick={() => void take()}
            >
              {CHATS_MESSAGES.take}
            </Button>
          ))}
      </header>

      {canVerifyTransfers && <ChatTransfersPanel sessionId={sessionId} refreshKey={messageCount} />}

      {/* Messages */}
      <ol ref={listRef} className="flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-2">
        {messages.map((message, index) => {
          const previous = messages[index - 1];
          const newDay = !previous || chatDayKey(previous.sentAt) !== chatDayKey(message.sentAt);
          const newAuthor =
            newDay ||
            previous.author !== message.author ||
            previous.authorName !== message.authorName;

          return (
            <Fragment key={message.id}>
              {newDay && (
                <li className="sticky top-0 z-10 my-3 flex justify-center">
                  <span className="rounded-full bg-surface-container-lowest/95 px-3 py-1 text-[11px] font-semibold text-on-surface-variant shadow-sm ring-1 ring-surface-variant/20 backdrop-blur">
                    {formatDayLabel(message.sentAt)}
                  </span>
                </li>
              )}
              <ChatMessageBubble
                message={message}
                showAuthor={newAuthor}
                onOpenFile={setOpenFile}
              />
            </Fragment>
          );
        })}
      </ol>

      {openFile?.mediaType && (
        <RemoteFileDialog
          title={CHATS_MESSAGES.attachmentTitle(name)}
          alt={CHATS_MESSAGES.attachmentAlt(name)}
          load={() => chatsApi.media(sessionId, openFile.id)}
          onClose={() => setOpenFile(null)}
        />
      )}

      {/* Footer: reply, or why it is not possible */}
      <footer className="border-t border-surface-variant/20 bg-surface-container-lowest px-3 pb-3 pt-2.5">
        {canWrite && (
          <form onSubmit={(event) => void handleSubmit(event)}>
            <div className="flex items-end gap-2">
              <label htmlFor="chat-reply" className="sr-only">
                {CHATS_MESSAGES.placeholder}
              </label>
              {/* 16px text: smaller inputs make iOS zoom in on focus */}
              <textarea
                id="chat-reply"
                ref={composerRef}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  resizeComposer();
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                maxLength={REPLY_MAX_LENGTH}
                rows={1}
                placeholder={CHATS_MESSAGES.placeholder}
                className="max-h-32 min-h-11 flex-1 resize-none rounded-3xl border border-outline-variant/50 bg-surface-container-low px-4 py-2.5 text-base leading-snug text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
              <button
                type="submit"
                aria-label={CHATS_MESSAGES.send}
                disabled={busy !== null || draft.trim().length === 0}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary shadow-sm transition-all hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SendHorizontal
                  className={`h-5 w-5 ${busy === 'reply' ? 'animate-pulse' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
            <p className="mt-1.5 px-2 text-[11px] text-on-surface-variant">
              {isWithStaff ? CHATS_MESSAGES.sendHint : CHATS_MESSAGES.sendTakesHint}
            </p>
          </form>
        )}

        {canAct && !session.canReply && (
          <p className="rounded-2xl bg-amber-50 p-3 text-xs font-medium text-amber-950 ring-1 ring-amber-300">
            {CHATS_MESSAGES.windowClosed}
          </p>
        )}

        {!canAct && (
          <p className="p-2 text-center text-xs text-on-surface-variant">
            {CHATS_MESSAGES.readOnly}
          </p>
        )}
      </footer>
    </section>
  );
}
