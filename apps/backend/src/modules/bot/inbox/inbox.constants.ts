export const INBOX_PATHS = {
  list: '/',
  detail: '/:id',
  take: '/:id/take',
  reply: '/:id/messages',
  release: '/:id/release',
  media: '/:id/messages/:messageId/media',
} as const;

/** Files the inbox may show: photos and PDFs (anything else could carry active content). */
export const INBOX_VIEWABLE_MEDIA = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export const INBOX_REPLY_MAX_LENGTH = 1000;

/** Texts sent to the customer (Spanish). */
export const INBOX_MESSAGES = {
  /** Sent to the customer when staff hands the conversation back to the bot. */
  backToBot:
    '🤖 Listo, te dejo de nuevo con el asistente de Naticake. Escríbeme cuando quieras hacer un pedido 🍪',
  /** Prefix of every staff reply, so the customer knows a person is writing. */
  staffPrefix: (firstName: string) => `💬 *${firstName}*: `,
  /** Used when the staff member has no usable name. */
  staffFallbackName: 'Naticake',
} as const;

/** "💬 *Ana*: " is for the customer; the inbox already shows who wrote it. */
export const STAFF_PREFIX_PATTERN = /^💬 \*[^*\n]+\*: /u;

/** Validation messages shown to the operator (Spanish). */
export const INBOX_VALIDATION_MESSAGES = {
  invalidId: 'La conversación no es válida.',
  invalidFilter: 'El filtro no es válido.',
  emptyReply: 'Escribe un mensaje.',
  replyTooLong: `El mensaje no puede superar ${INBOX_REPLY_MAX_LENGTH} caracteres.`,
} as const;
