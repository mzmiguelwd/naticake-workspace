import { z } from 'zod';

const MAX_ENDPOINT_LENGTH = 1000;
const MAX_KEY_LENGTH = 200;

/** Body of POST /push/subscriptions: PushSubscription.toJSON() from the browser. */
export const subscribeSchema = z.strictObject({
  endpoint: z.url({ protocol: /^https$/ }).max(MAX_ENDPOINT_LENGTH),
  keys: z.object({
    p256dh: z.string().min(1).max(MAX_KEY_LENGTH),
    auth: z.string().min(1).max(MAX_KEY_LENGTH),
  }),
  // Browsers add it; not needed.
  expirationTime: z.number().nullable().optional(),
});

export const unsubscribeSchema = z.strictObject({
  endpoint: z.url().max(MAX_ENDPOINT_LENGTH),
});

export type SubscribeInput = z.infer<typeof subscribeSchema>;
