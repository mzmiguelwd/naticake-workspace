import { formatCop } from '../../shared/money/index.js';
import { MINUTE_MS } from '../../shared/time/time.constants.js';
import { formatLocalDateTime } from '../../shared/time/time.format.js';

/** Reminders and expirations run this often. */
export const DUE_JOB_INTERVAL_MS = MINUTE_MS;

/** Files a customer may send as proof. WhatsApp images are JPEG; receipts often come as PDF. */
export const PROOF_MIME_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
} as const;
export type ProofMimeType = keyof typeof PROOF_MIME_TYPES;

export const PROOF_LIMITS = {
  maxBytes: 10 * 1024 * 1024,
  rejectReasonMin: 5,
  rejectReasonMax: 200,
  referenceMax: 100,
} as const;

/** Supabase answers in well under this; a hung request must not hold a staff screen. */
export const PROOF_STORAGE_TIMEOUT_MS = 15_000;

/** Stored as the cancellation reason (5 to 200 characters, as the state machine requires). */
export const EXPIRED_CANCEL_REASON = 'Comprobante de transferencia no recibido a tiempo.';

const at = (instant: Date) => formatLocalDateTime(instant);

/** Customer-facing WhatsApp messages (Spanish). */
export const TRANSFER_MESSAGES = {
  proofReceived: (orderNumber: number) =>
    `📸 ¡Recibimos tu comprobante del pedido *#${orderNumber}*! Lo estamos verificando y te avisamos apenas quede confirmado.`,
  proofNeedsPerson:
    'Recibimos tu archivo 📎. Una persona del equipo lo revisa y te escribe enseguida.',
  invalidFile: `No pudimos recibir ese archivo. Envía el comprobante como foto (JPG o PNG) o PDF de máximo ${PROOF_LIMITS.maxBytes / 1024 / 1024} MB.`,
  confirmed: (orderNumber: number) =>
    `✅ ¡Pago confirmado! Tu pedido *#${orderNumber}* queda listo para prepararse en la fecha y hora acordadas 👩‍🍳.`,
  partiallyConfirmed: (orderNumber: number, balance: number) =>
    `✅ Confirmamos un pago del pedido *#${orderNumber}*. Falta *${formatCop(balance)}*: envía el comprobante del saldo cuando lo transfieras.`,
  rejected: (orderNumber: number, reason: string, dueAt: Date) =>
    `⚠️ No pudimos confirmar el comprobante del pedido *#${orderNumber}*: ${reason}\n\nEnvía uno nuevo antes del ${at(dueAt)}, o escríbenos si necesitas ayuda.`,
  reminder: (orderNumber: number, dueAt: Date) =>
    `⏰ Recuerda enviar el comprobante del pedido *#${orderNumber}* antes del ${at(dueAt)}. Si no llega, el pedido se cancela automáticamente.`,
  expired: (orderNumber: number) =>
    `⌛ Cancelamos el pedido *#${orderNumber}* porque no recibimos el comprobante a tiempo. Si todavía lo quieres, escríbenos y lo armamos de nuevo 🍪`,
} as const;
