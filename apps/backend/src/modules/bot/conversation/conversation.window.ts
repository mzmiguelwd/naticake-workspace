import { BOT_TIMING } from '../bot.constants.js';

/** True while WhatsApp still accepts free text: 24 h since the customer's last message. */
export function isWithinFreeTextWindow(lastCustomerMessageAt: Date, now: Date): boolean {
  return now.getTime() - lastCustomerMessageAt.getTime() <= BOT_TIMING.freeTextWindowMs;
}
