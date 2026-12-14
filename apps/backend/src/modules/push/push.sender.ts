import webpush from 'web-push';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { PUSH_TTL_SECONDS } from './push.constants.js';
import type { PushSender } from './push.types.js';

export interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

/** Statuses with which push services say the subscription no longer exists. */
const GONE_STATUSES = new Set<number>([HTTP_STATUS.notFound, HTTP_STATUS.gone]);

/** Sends through the browser vendors' push services (Web Push protocol, VAPID). */
export function createWebPushSender(config: VapidConfig): PushSender {
  webpush.setVapidDetails(config.subject, config.publicKey, config.privateKey);

  return async (subscription, payload) => {
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        JSON.stringify(payload),
        { TTL: PUSH_TTL_SECONDS, urgency: 'high' },
      );
      return 'sent';
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode;
      return statusCode !== undefined && GONE_STATUSES.has(statusCode) ? 'gone' : 'failed';
    }
  };
}
