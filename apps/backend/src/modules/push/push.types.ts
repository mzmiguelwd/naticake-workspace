/** A browser subscription, as PushManager.subscribe() returns it (toJSON). */
export interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/** What the service worker receives: it shows `title` and `body` and opens `url`. */
export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

export interface StoredPushSubscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export type PushSendResult = 'sent' | 'gone' | 'failed';

/** Sends one notification; 'gone' means the subscription no longer exists (delete it). */
export type PushSender = (
  subscription: StoredPushSubscription,
  payload: PushPayload,
) => Promise<PushSendResult>;

/** Alerts other modules can raise for the staff. */
export interface StaffAlerts {
  /** A customer sent a file in WhatsApp: a proof to verify (orderNumber null: order unknown). */
  proofReceived(input: {
    sessionId: string;
    isTest: boolean;
    orderNumber: number | null;
  }): Promise<void>;
}
