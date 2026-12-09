import { httpErrors } from '../../../shared/errors/app-error.js';

/** Errors shown to the operator (Spanish). */
export const ORDER_NOTICE_ERRORS = {
  notFound: { code: 'ORDER_NOT_FOUND', message: 'El pedido no existe.' },
  notWhatsApp: {
    code: 'ORDER_NOT_FROM_WHATSAPP',
    message: 'Solo se puede avisar por WhatsApp a pedidos que llegaron por WhatsApp.',
  },
  notReady: {
    code: 'ORDER_NOT_READY',
    message: 'Solo se puede avisar al cliente cuando el pedido está listo.',
  },
  alreadyNotified: { code: 'CUSTOMER_ALREADY_NOTIFIED', message: 'Al cliente ya se le avisó.' },
  noConversation: {
    code: 'NO_WHATSAPP_CONVERSATION',
    message: 'No encontramos la conversación de WhatsApp de este pedido. Avísale por llamada.',
  },
  outsideWindow: {
    code: 'OUTSIDE_WHATSAPP_WINDOW',
    message:
      'Pasaron más de 24 h desde el último mensaje del cliente y WhatsApp no permite escribirle. Avísale por llamada.',
  },
  sendFailed: {
    code: 'NOTICE_SEND_FAILED',
    message: 'WhatsApp no aceptó el mensaje. Intenta de nuevo en un momento.',
  },
} as const;

type UnprocessableNotice = 'notWhatsApp' | 'noConversation' | 'outsideWindow' | 'sendFailed';
type ConflictNotice = 'notReady' | 'alreadyNotified';

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const noticeErrors = {
  notFound: () =>
    httpErrors.notFound(ORDER_NOTICE_ERRORS.notFound.code, ORDER_NOTICE_ERRORS.notFound.message),
  unprocessable: (key: UnprocessableNotice) =>
    httpErrors.unprocessable(ORDER_NOTICE_ERRORS[key].code, ORDER_NOTICE_ERRORS[key].message),
  conflict: (key: ConflictNotice) =>
    httpErrors.conflict(ORDER_NOTICE_ERRORS[key].code, ORDER_NOTICE_ERRORS[key].message),
};
