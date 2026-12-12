export type ChatStatus = 'ACTIVE' | 'HANDOFF' | 'CLOSED';
export type InboxFilter = 'HANDOFF' | 'ACTIVE';

export interface ChatMessage {
  id: string;
  /** customer · bot (or automatic notice) · staff (written from this inbox). */
  author: 'customer' | 'bot' | 'staff';
  authorName: string | null;
  text: string;
  mediaType: string | null;
  sentAt: string;
}

export interface ChatSession {
  id: string;
  customerPhone: string;
  customerName: string | null;
  status: ChatStatus;
  handoffAt: string | null;
  lastCustomerMessageAt: string;
  /** False after 24 h without customer messages: WhatsApp no longer accepts free text. */
  canReply: boolean;
  /** The customer sent a transfer proof that nobody has reviewed yet. */
  hasPendingTransfer: boolean;
  lastMessage: ChatMessage | null;
}

export interface ChatInbox {
  data: ChatSession[];
  /** Conversations waiting for a person (shown as a badge on the Chats tab). */
  waiting: number;
}

export interface ChatConversation {
  session: ChatSession;
  messages: ChatMessage[];
}
