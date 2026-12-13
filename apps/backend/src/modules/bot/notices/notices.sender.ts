import type { ChatSessionSnapshot } from '../conversation/conversation.types.js';
import { isWithinFreeTextWindow } from '../conversation/conversation.window.js';
import type { SendNoticeResult } from './notices.types.js';

export interface OrderConversationSenderDeps {
  findOrderConversation(orderId: string): Promise<ChatSessionSnapshot | null>;
  send(session: ChatSessionSnapshot, text: string): Promise<void>;
  now?: () => Date;
}

/** Writes to the order's chat. Outside Meta's 24 h window only a template could be sent. */
export function createOrderConversationSender(deps: OrderConversationSenderDeps) {
  const now = deps.now ?? (() => new Date());

  return async function sendToOrderConversation(
    orderId: string,
    text: string,
  ): Promise<SendNoticeResult> {
    const session = await deps.findOrderConversation(orderId);
    if (!session) return 'no_conversation';
    if (!isWithinFreeTextWindow(session.lastCustomerMessageAt, now())) return 'outside_window';

    await deps.send(session, text);
    return 'sent';
  };
}
