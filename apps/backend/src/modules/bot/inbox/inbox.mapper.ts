import { isWithinFreeTextWindow } from '../conversation/conversation.window.js';
import { STAFF_PREFIX_PATTERN } from './inbox.constants.js';
import type { InboxMessageRow } from './inbox.repository.js';
import type { InboxMessageDto, InboxSessionDto, InboxSessionSummary } from './inbox.types.js';

export function toMessageDto(row: InboxMessageRow): InboxMessageDto {
  const author = row.role === 'USER' ? 'customer' : row.sentBy ? 'staff' : 'bot';
  return {
    id: row.id,
    author,
    authorName: row.sentBy?.name ?? null,
    text: author === 'staff' ? row.content.replace(STAFF_PREFIX_PATTERN, '') : row.content,
    mediaType: row.mediaType,
    sentAt: row.createdAt.toISOString(),
  };
}

export function toSessionDto(
  row: InboxSessionSummary,
  now: Date,
  hasPendingTransfer = false,
): InboxSessionDto {
  const last = row.messages?.[0];
  return {
    id: row.id,
    customerPhone: row.customerPhone,
    customerName: row.customer.name,
    status: row.status,
    handoffAt: row.handoffAt?.toISOString() ?? null,
    lastCustomerMessageAt: row.lastCustomerMessageAt.toISOString(),
    canReply: isWithinFreeTextWindow(row.lastCustomerMessageAt, now),
    hasPendingTransfer,
    lastMessage: last ? toMessageDto(last) : null,
  };
}
