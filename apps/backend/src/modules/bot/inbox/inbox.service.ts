import { isWithinFreeTextWindow } from '../conversation/conversation.window.js';
import { INBOX_MESSAGES } from './inbox.constants.js';
import { inboxErrors } from './inbox.errors.js';
import { toMessageDto, toSessionDto } from './inbox.mapper.js';
import type { InboxDeps, InboxStatusFilter } from './inbox.types.js';

/** The inbox use cases, independent of HTTP so they can be tested with fakes. */
export function createInboxService(deps: InboxDeps) {
  const now = deps.now ?? (() => new Date());

  async function openConversation(sessionId: string, isTest: boolean) {
    const found = await deps.findConversation(sessionId, isTest);
    if (!found || found.session.status === 'CLOSED') throw inboxErrors.notFound();
    return found;
  }

  return {
    async list(isTest: boolean, status: InboxStatusFilter) {
      const at = now();
      const [rows, waiting] = await Promise.all([
        deps.listSessions(isTest, status, at),
        deps.countWaiting(isTest, at),
      ]);
      return { data: rows.map((row) => toSessionDto(row, at)), waiting };
    },

    async get(sessionId: string, isTest: boolean) {
      const { session, messages } = await openConversation(sessionId, isTest);
      return {
        session: toSessionDto(session, now()),
        messages: messages.map(toMessageDto),
      };
    },

    /** Staff takes a conversation from the bot (the bot stops answering it). */
    async take(sessionId: string, isTest: boolean) {
      await openConversation(sessionId, isTest);
      if (!(await deps.take(sessionId, isTest, now()))) throw inboxErrors.notWithBot();
    },

    /** Staff replies. Writing to a conversation the bot still had takes it first. */
    async reply(
      sessionId: string,
      isTest: boolean,
      text: string,
      staff: { id: string; name: string },
    ) {
      const { session } = await openConversation(sessionId, isTest);
      if (!isWithinFreeTextWindow(session.lastCustomerMessageAt, now())) {
        throw inboxErrors.outsideWindow();
      }
      if (session.status === 'ACTIVE') await deps.take(sessionId, isTest, now());

      const firstName = staff.name.trim().split(/\s+/)[0] || INBOX_MESSAGES.staffFallbackName;
      try {
        await deps.send(
          session,
          `${INBOX_MESSAGES.staffPrefix(firstName)}${text.trim()}`,
          staff.id,
        );
      } catch {
        throw inboxErrors.sendFailed();
      }
    },

    /** Staff hands the conversation back to the bot and tells the customer. */
    async release(sessionId: string, isTest: boolean) {
      const { session } = await openConversation(sessionId, isTest);
      if (session.status !== 'HANDOFF') throw inboxErrors.notInHandoff();
      if (!(await deps.release(sessionId, isTest, deps.resetFlow(session.context)))) {
        throw inboxErrors.notInHandoff();
      }
      // Best effort: outside the 24 h window the bot simply answers the next message.
      if (isWithinFreeTextWindow(session.lastCustomerMessageAt, now())) {
        await deps.send(session, INBOX_MESSAGES.backToBot, null).catch(() => undefined);
      }
    },
  };
}

export type InboxService = ReturnType<typeof createInboxService>;
