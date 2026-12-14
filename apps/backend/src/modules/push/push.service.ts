import type { Logger } from 'pino';

import { chatUrl, PUSH_MESSAGES } from './push.constants.js';
import type { PushRepository } from './push.repository.js';
import type { PushPayload, PushSender, PushSubscriptionInput, StaffAlerts } from './push.types.js';

export interface PushServiceDependencies {
  repository: Pick<PushRepository, 'upsert' | 'remove' | 'removeGone' | 'findTransferVerifiers'>;
  /** Null when the VAPID keys are not configured: nothing is sent. */
  sender: PushSender | null;
  /** Public key the browser needs to subscribe (null: notifications off). */
  publicKey: string | null;
  logger: Logger;
}

export function createPushService(deps: PushServiceDependencies) {
  async function sendToAll(
    subscriptions: Awaited<ReturnType<PushRepository['findTransferVerifiers']>>,
    payload: PushPayload,
  ) {
    const sender = deps.sender;
    if (!sender) return;
    const results = await Promise.all(
      subscriptions.map(async (subscription) => {
        const result = await sender(subscription, payload);
        if (result === 'gone') await deps.repository.removeGone(subscription.endpoint);
        return result;
      }),
    );
    const failed = results.filter((result) => result === 'failed').length;
    if (failed > 0) deps.logger.warn({ failed, total: results.length }, 'Some pushes failed');
  }

  const alerts: StaffAlerts = {
    async proofReceived({ sessionId, isTest, orderNumber }) {
      if (!deps.sender) return;
      try {
        const prefix = isTest ? PUSH_MESSAGES.testPrefix : '';
        const payload: PushPayload =
          orderNumber === null
            ? {
                title: `${prefix}${PUSH_MESSAGES.fileTitle}`,
                body: PUSH_MESSAGES.fileBody,
                url: chatUrl(sessionId),
                tag: `chat-${sessionId}`,
              }
            : {
                title: `${prefix}${PUSH_MESSAGES.proofTitle}`,
                body: PUSH_MESSAGES.proofBody(orderNumber),
                url: chatUrl(sessionId),
                tag: `chat-${sessionId}`,
              };
        await sendToAll(await deps.repository.findTransferVerifiers(isTest), payload);
      } catch (error) {
        // A notification must never break the conversation that raised it.
        deps.logger.error({ err: error, sessionId }, 'Could not notify the staff');
      }
    },
  };

  return {
    alerts,

    /** What the browser needs to subscribe; null when notifications are not configured. */
    getConfig(): { publicKey: string | null } {
      return { publicKey: deps.sender ? deps.publicKey : null };
    },

    subscribe(userId: string, input: PushSubscriptionInput, userAgent: string | null) {
      return deps.repository.upsert(userId, input, userAgent);
    },

    unsubscribe(userId: string, endpoint: string) {
      return deps.repository.remove(userId, endpoint);
    },
  };
}

export type PushService = ReturnType<typeof createPushService>;
