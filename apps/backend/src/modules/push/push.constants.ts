import { MINUTE_MS } from '../../shared/time/time.constants.js';

export const PUSH_PATHS = { config: '/config', subscriptions: '/subscriptions' } as const;

/** Turning notifications on or off happens a few times per device, never in bursts. */
export const PUSH_RATE_LIMIT = { windowMs: MINUTE_MS, limit: 30 } as const;

/** A proof waits for a person: the push service keeps trying for one hour, then drops it. */
export const PUSH_TTL_SECONDS = 60 * 60;

/** Screen of the app the notification opens (the frontend route of Chats and its panel param). */
export const chatUrl = (sessionId: string) => `/chats?id=${encodeURIComponent(sessionId)}`;

/**
 * Text of the notifications (Spanish). No customer names or phones: they show on lock screens.
 * `tag` groups them per conversation, so a second file replaces the first one.
 */
export const PUSH_MESSAGES = {
  proofTitle: 'Comprobante por verificar',
  proofBody: (orderNumber: number) =>
    `Pedido #${orderNumber}: revisa el pago en Chats y confírmalo.`,
  fileTitle: 'Un cliente envió un archivo',
  fileBody: 'Revisa en Chats a qué pedido corresponde el comprobante.',
  testPrefix: '[Prueba] ',
} as const;
