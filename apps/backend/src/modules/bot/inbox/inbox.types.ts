import type { InboxMessageRow, InboxSessionRow } from './inbox.repository.js';

export type InboxStatusFilter = 'HANDOFF' | 'ACTIVE';

export interface InboxMessageDto {
  id: string;
  /** customer · bot (or automatic notice) · staff (written from this inbox). */
  author: 'customer' | 'bot' | 'staff';
  authorName: string | null;
  text: string;
  mediaType: string | null;
  sentAt: string;
}

export interface InboxSessionDto {
  id: string;
  customerPhone: string;
  customerName: string | null;
  status: 'ACTIVE' | 'HANDOFF' | 'CLOSED';
  handoffAt: string | null;
  lastCustomerMessageAt: string;
  /** False after 24 h without customer messages: WhatsApp no longer accepts free text. */
  canReply: boolean;
  /** The customer sent a transfer proof that nobody has reviewed yet. */
  hasPendingTransfer: boolean;
  lastMessage: InboxMessageDto | null;
}

export type InboxSessionSummary = Omit<InboxSessionRow, 'messages'> & {
  messages?: InboxMessageRow[];
};

export interface InboxDeps {
  listSessions(isTest: boolean, status: InboxStatusFilter, now: Date): Promise<InboxSessionRow[]>;
  countWaiting(isTest: boolean, now: Date): Promise<number>;
  findConversation(
    sessionId: string,
    isTest: boolean,
  ): Promise<{
    session: Omit<InboxSessionRow, 'messages'> & { context: unknown };
    messages: InboxMessageRow[];
  } | null>;
  take(sessionId: string, isTest: boolean, now: Date): Promise<boolean>;
  /** Hands the session back to the bot with a clean flow. */
  release(sessionId: string, isTest: boolean, context: unknown): Promise<boolean>;
  /** Writes to the customer and stores the message (sentById = staff member). */
  send(
    session: { id: string; customerPhone: string },
    text: string,
    sentById: string | null,
  ): Promise<void>;
  /** Context to keep when the bot takes the conversation back (cart kept, flow restarted). */
  resetFlow(context: unknown): unknown;
  findPendingTransferPhones(phones: string[], isTest: boolean): Promise<Set<string>>;
  findMessageMedia(sessionId: string, messageId: string, isTest: boolean): Promise<string | null>;
  /** Fetches a file from WhatsApp for one request; null when WhatsApp is not configured. */
  downloadMedia: ((mediaId: string) => Promise<{ data: Buffer; mimeType: string }>) | null;
  now?: () => Date;
}
