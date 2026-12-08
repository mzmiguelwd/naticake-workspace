import { MINUTE_MS } from '../../shared/time/time.constants.js';

export const WHATSAPP_PATHS = {
  webhook: '/',
} as const;

export const WHATSAPP_LIMITS = {
  /** Meta rejects text bodies longer than this. */
  textMaxLength: 4096,
  /** Interactive message limits (Meta). Longer values are truncated. */
  buttonTitleMax: 20,
  maxButtons: 3,
  listButtonMax: 20,
  listRowTitleMax: 24,
  listRowDescriptionMax: 72,
  listSectionTitleMax: 24,
  listMaxRows: 10,
  productListMaxItems: 30,
  productListMaxSections: 10,
  productListHeaderMax: 60,
  interactiveBodyMax: 1024,
  /** Raw webhook bodies are small JSON documents. */
  webhookBodyLimit: '1mb',
} as const;

/** Dedicated limiter for Meta's webhook calls (RF-HT14-10). */
export const WHATSAPP_WEBHOOK_RATE_LIMIT = { windowMs: MINUTE_MS, limit: 300 } as const;

export const WHATSAPP_GRAPH_BASE_URL = 'https://graph.facebook.com';

/** Inbound message types the bot can read. Everything else gets a polite fallback. */
export const SUPPORTED_INBOUND_TYPES = [
  'text',
  'image',
  'document',
  'interactive',
  'button',
  // Cart submitted from the WhatsApp catalog (native cart).
  'order',
] as const;

export const SIGNATURE_HEADER = 'x-hub-signature-256';
