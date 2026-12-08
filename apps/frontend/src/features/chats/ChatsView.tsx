import { useState } from 'react';
import { Info } from 'lucide-react';

import { PageHeader } from '../../components/ui/PageHeader';
import { CHATS_MESSAGES } from './chats.constants';
import { ChatConversationPanel } from './components/ChatConversationPanel';
import { ChatInbox } from './components/ChatInbox';

/** Shared by Caja and Cocina (bottom navigation): the WhatsApp inbox. */
export function ChatsView() {
  const [openId, setOpenId] = useState<string | null>(null);

  // An open conversation takes the whole screen, like a chat app.
  if (openId) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 pt-3 sm:px-4">
        <ChatConversationPanel sessionId={openId} onBack={() => setOpenId(null)} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6 pb-24">
      <PageHeader title={CHATS_MESSAGES.title} description={CHATS_MESSAGES.description} />
      <ChatInbox onOpen={setOpenId} />
      <p className="flex items-start gap-2 px-1 text-xs text-on-surface-variant">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{CHATS_MESSAGES.howItWorks}</span>
      </p>
    </div>
  );
}
