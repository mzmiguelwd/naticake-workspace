import { z } from 'zod';

import { INBOX_REPLY_MAX_LENGTH, INBOX_VALIDATION_MESSAGES } from './inbox.constants.js';

export const inboxIdParamSchema = z.object({ id: z.uuid(INBOX_VALIDATION_MESSAGES.invalidId) });

export const inboxMediaParamSchema = z.object({
  id: z.uuid(INBOX_VALIDATION_MESSAGES.invalidId),
  messageId: z.uuid(INBOX_VALIDATION_MESSAGES.invalidId),
});

export const inboxListQuerySchema = z.object({
  status: z.enum(['HANDOFF', 'ACTIVE'], INBOX_VALIDATION_MESSAGES.invalidFilter).default('HANDOFF'),
});

export const inboxReplySchema = z.object({
  text: z
    .string(INBOX_VALIDATION_MESSAGES.emptyReply)
    .trim()
    .min(1, INBOX_VALIDATION_MESSAGES.emptyReply)
    .max(INBOX_REPLY_MAX_LENGTH, INBOX_VALIDATION_MESSAGES.replyTooLong),
});
