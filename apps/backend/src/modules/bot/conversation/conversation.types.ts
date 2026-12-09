import type { ChatSessionStatus } from '../../../generated/prisma/enums.js';

export interface InboundRecordInput {
  phone: string;
  profileName: string | null;
  waMessageId: string;
  content: string;
  mediaType: 'image' | 'document' | null;
  mediaId: string | null;
  receivedAt: Date;
}

export type InboundRecordResult =
  | { status: 'duplicate' }
  | {
      status: 'recorded';
      sessionId: string;
      isTest: boolean;
      sessionStatus: ChatSessionStatus;
      isNewSession: boolean;
    };

export interface OutboundRecordInput {
  sessionId: string;
  role: 'ASSISTANT' | 'SYSTEM' | 'TOOL';
  content: string;
  waMessageId?: string | null;
  toolName?: string | null;
  tokensUsed?: number | null;
  sentById?: string | null;
}

export interface ChatSessionSnapshot {
  id: string;
  customerPhone: string;
  customerName: string | null;
  isTest: boolean;
  status: ChatSessionStatus;
  context: unknown;
  lastCustomerMessageAt: Date;
  expiresAt: Date;
}

export interface ChatHistoryMessage {
  role: 'USER' | 'ASSISTANT' | 'TOOL' | 'SYSTEM';
  content: string;
  toolName: string | null;
  mediaType: string | null;
  mediaId: string | null;
  createdAt: Date;
}

/** Produces the bot's answer for a session. Replaced by the LLM orchestrator. */
export type SessionProcessor = (sessionId: string) => Promise<void>;
