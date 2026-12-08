import { type Request, type Response, Router } from 'express';
import { z } from 'zod';

import { getDataScope } from '../../shared/context/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import type { InboxMessageRow, InboxSessionRow } from './bot.inbox.repository.js';

/** Meta's free-text window: after 24 h without customer messages only templates can be sent. */
export const FREE_TEXT_WINDOW_MS = 24 * 60 * 60 * 1000;
export const INBOX_REPLY_MAX_LENGTH = 1000;

export const INBOX_MESSAGES = {
  /** Sent to the customer when staff hands the conversation back to the bot. */
  backToBot:
    '🤖 Listo, te dejo de nuevo con el asistente de Naticake. Escríbeme cuando quieras hacer un pedido 🍪',
  /** Prefix of every staff reply, so the customer knows a person is writing. */
  staffPrefix: (firstName: string) => `💬 *${firstName}*: `,
} as const;

export const INBOX_ERRORS = {
  notFound: { code: 'CHAT_NOT_FOUND', message: 'La conversación no existe o ya se cerró.' },
  notWithBot: {
    code: 'CHAT_NOT_WITH_BOT',
    message: 'Esta conversación ya la está atendiendo una persona.',
  },
  notInHandoff: {
    code: 'CHAT_NOT_IN_HANDOFF',
    message: 'Esta conversación ya está con el asistente automático.',
  },
  outsideWindow: {
    code: 'OUTSIDE_WHATSAPP_WINDOW',
    message:
      'Pasaron más de 24 h desde el último mensaje del cliente y WhatsApp no permite escribirle. Llámalo o espera a que vuelva a escribir.',
  },
  sendFailed: {
    code: 'CHAT_SEND_FAILED',
    message: 'WhatsApp no aceptó el mensaje. Intenta de nuevo en un momento.',
  },
} as const;

type InboxError = keyof typeof INBOX_ERRORS;
const fail = (key: InboxError) => {
  const { code, message } = INBOX_ERRORS[key];
  if (key === 'notFound') return httpErrors.notFound(code, message);
  if (key === 'notWithBot' || key === 'notInHandoff') return httpErrors.conflict(code, message);
  return httpErrors.unprocessable(code, message);
};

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
  lastMessage: InboxMessageDto | null;
}

/** "💬 *Ana*: " is for the customer; the inbox already shows who wrote it. */
const STAFF_PREFIX_PATTERN = /^💬 \*[^*\n]+\*: /u;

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
  row: Omit<InboxSessionRow, 'messages'> & { messages?: InboxMessageRow[] },
  now: Date,
): InboxSessionDto {
  const last = row.messages?.[0];
  return {
    id: row.id,
    customerPhone: row.customerPhone,
    customerName: row.customer.name,
    status: row.status,
    handoffAt: row.handoffAt?.toISOString() ?? null,
    lastCustomerMessageAt: row.lastCustomerMessageAt.toISOString(),
    canReply: now.getTime() - row.lastCustomerMessageAt.getTime() <= FREE_TEXT_WINDOW_MS,
    lastMessage: last ? toMessageDto(last) : null,
  };
}

export interface InboxDeps {
  listSessions(
    isTest: boolean,
    status: 'HANDOFF' | 'ACTIVE',
    now: Date,
  ): Promise<InboxSessionRow[]>;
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
  now?: () => Date;
}

/** The inbox use cases, independent of HTTP so they can be tested with fakes. */
export function createInboxService(deps: InboxDeps) {
  const now = deps.now ?? (() => new Date());

  async function openConversation(sessionId: string, isTest: boolean) {
    const found = await deps.findConversation(sessionId, isTest);
    if (!found || found.session.status === 'CLOSED') throw fail('notFound');
    return found;
  }

  return {
    async list(isTest: boolean, status: 'HANDOFF' | 'ACTIVE') {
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
      if (!(await deps.take(sessionId, isTest, now()))) throw fail('notWithBot');
    },

    /** Staff replies. Writing to a conversation the bot still had takes it first. */
    async reply(
      sessionId: string,
      isTest: boolean,
      text: string,
      staff: { id: string; name: string },
    ) {
      const { session } = await openConversation(sessionId, isTest);
      if (now().getTime() - session.lastCustomerMessageAt.getTime() > FREE_TEXT_WINDOW_MS) {
        throw fail('outsideWindow');
      }
      if (session.status === 'ACTIVE') await deps.take(sessionId, isTest, now());

      const firstName = staff.name.trim().split(/\s+/)[0] || 'Naticake';
      try {
        await deps.send(
          session,
          `${INBOX_MESSAGES.staffPrefix(firstName)}${text.trim()}`,
          staff.id,
        );
      } catch {
        throw fail('sendFailed');
      }
    },

    /** Staff hands the conversation back to the bot and tells the customer. */
    async release(sessionId: string, isTest: boolean) {
      const { session } = await openConversation(sessionId, isTest);
      if (session.status !== 'HANDOFF') throw fail('notInHandoff');
      if (!(await deps.release(sessionId, isTest, deps.resetFlow(session.context)))) {
        throw fail('notInHandoff');
      }
      // Best effort: outside the 24 h window the bot simply answers the next message.
      const canWrite =
        now().getTime() - session.lastCustomerMessageAt.getTime() <= FREE_TEXT_WINDOW_MS;
      if (canWrite) await deps.send(session, INBOX_MESSAGES.backToBot, null).catch(() => undefined);
    },
  };
}

export type InboxService = ReturnType<typeof createInboxService>;

const idParams = z.object({ id: z.uuid('La conversación no es válida.') });
const listQuery = z.object({
  status: z.enum(['HANDOFF', 'ACTIVE'], 'El filtro no es válido.').default('HANDOFF'),
});
const replyBody = z.object({
  text: z
    .string('Escribe un mensaje.')
    .trim()
    .min(1, 'Escribe un mensaje.')
    .max(
      INBOX_REPLY_MAX_LENGTH,
      `El mensaje no puede superar ${INBOX_REPLY_MAX_LENGTH} caracteres.`,
    ),
});

/** /chats: the WhatsApp inbox shared by Caja and Cocina (chats:view to read, chats:handoff to act). */
export function createInboxRouter(service: InboxService): Router {
  const router = Router();
  const view = [authenticate, requirePermission(PERMISSIONS.chatsView)];
  const act = [authenticate, requirePermission(PERMISSIONS.chatsHandoff)];

  router.get('/', ...view, async (req: Request, res: Response) => {
    const { status } = listQuery.parse(req.query);
    res.status(HTTP_STATUS.ok).json(await service.list(getDataScope().isTest, status));
  });

  router.get('/:id', ...view, async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    res.status(HTTP_STATUS.ok).json(await service.get(id, getDataScope().isTest));
  });

  router.post('/:id/take', ...act, async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    await service.take(id, getDataScope().isTest);
    res.status(HTTP_STATUS.noContent).end();
  });

  router.post('/:id/messages', ...act, async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    const { text } = replyBody.parse(req.body);
    if (!req.user) throw httpErrors.unauthorized();
    await service.reply(id, getDataScope().isTest, text, { id: req.user.id, name: req.user.name });
    res.status(HTTP_STATUS.noContent).end();
  });

  router.post('/:id/release', ...act, async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    await service.release(id, getDataScope().isTest);
    res.status(HTTP_STATUS.noContent).end();
  });

  return router;
}
