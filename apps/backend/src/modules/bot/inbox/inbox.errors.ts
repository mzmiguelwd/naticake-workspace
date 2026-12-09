import { httpErrors } from '../../../shared/errors/app-error.js';

/** Errors shown to the operator (Spanish). */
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

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const inboxErrors = {
  notFound: () => httpErrors.notFound(INBOX_ERRORS.notFound.code, INBOX_ERRORS.notFound.message),
  notWithBot: () =>
    httpErrors.conflict(INBOX_ERRORS.notWithBot.code, INBOX_ERRORS.notWithBot.message),
  notInHandoff: () =>
    httpErrors.conflict(INBOX_ERRORS.notInHandoff.code, INBOX_ERRORS.notInHandoff.message),
  outsideWindow: () =>
    httpErrors.unprocessable(INBOX_ERRORS.outsideWindow.code, INBOX_ERRORS.outsideWindow.message),
  sendFailed: () =>
    httpErrors.unprocessable(INBOX_ERRORS.sendFailed.code, INBOX_ERRORS.sendFailed.message),
};
