import { MINUTE_MS } from '../../shared/time/time.constants.js';

const HOUR_MS = 60 * MINUTE_MS;

export const BOT_TIMING = {
  /** Meta's free-text window: a session expires 24 h after the customer's last message. */
  sessionTtlMs: 24 * HOUR_MS,
  /** After this long without customer messages, Meta only accepts pre-approved templates. */
  freeTextWindowMs: 24 * HOUR_MS,
  /** Wait this long after the last message to answer a burst at once (RF-HT15-2). */
  burstDebounceMs: 2_000,
} as const;

/** Used when the products in the cart carry no preparation time. */
export const BOT_DEFAULTS = {
  prepMinutes: 40,
} as const;

export const BOT_LIMITS = {
  /** Long replies are split into several WhatsApp messages (RF-HU20-3). */
  outboundChunkMax: 1_500,
  /** Messages of the conversation sent to the LLM as context (RF-HT15-5). */
  historyMessages: 10,
} as const;

/** Fixed replies (Spanish, shown to the customer). */
export const BOT_MESSAGES = {
  unsupportedType:
    'Por ahora solo puedo leer texto, imágenes y PDF. ¿Me lo escribes, por favor? 🙏',
  handoff: 'Listo 🙌 Un asesor del equipo de NatiCake te contactará pronto por este chat.',
  llmFailure: 'Estamos teniendo inconvenientes en este momento 🙏 Un asesor te atenderá pronto.',
  didNotUnderstand: 'Disculpa, no te entendí bien 🙈 ¿Me lo puedes escribir de otra forma?',
} as const;
