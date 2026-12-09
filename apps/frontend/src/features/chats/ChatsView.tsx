import { Info, MessagesSquare } from 'lucide-react';

import { MasterDetailLayout } from '../../components/layout/MasterDetailLayout';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { usePanelParam } from '../../hooks/usePanelParam';
import { CHAT_PANEL_PARAM, CHATS_MESSAGES } from './chats.constants';
import { ChatConversationPanel } from './components/ChatConversationPanel';
import { ChatInbox } from './components/ChatInbox';

/**
 * Shared by Caja and Cocina (bottom navigation): the WhatsApp inbox. Master-detail: on desktop
 * the waiting chats stay visible next to the open conversation; on phones the conversation
 * takes the screen, like a chat app.
 */
export function ChatsView() {
  const [openId, setOpenId] = usePanelParam(CHAT_PANEL_PARAM);

  return (
    <MasterDetailLayout
      hasSelection={openId !== null}
      fullHeightDetail
      header={<PageHeader title={CHATS_MESSAGES.title} description={CHATS_MESSAGES.description} />}
      list={
        <>
          <ChatInbox selectedId={openId} onOpen={setOpenId} />
          <p className="flex items-start gap-2 px-1 text-xs text-on-surface-variant">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{CHATS_MESSAGES.howItWorks}</span>
          </p>
        </>
      }
      detail={
        openId ? (
          <div className="w-full">
            <ChatConversationPanel key={openId} sessionId={openId} onBack={() => setOpenId(null)} />
          </div>
        ) : (
          <div className="w-full">
            <EmptyState
              icon={MessagesSquare}
              title={CHATS_MESSAGES.selectConversationTitle}
              description={CHATS_MESSAGES.selectConversationHint}
            />
          </div>
        )
      }
    />
  );
}
