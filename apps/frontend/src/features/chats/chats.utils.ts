import { parseMessage } from './chats.format';
import { CHATS_MESSAGES } from './chats.constants';
import type { ChatMessage, ChatSession } from './chats.types';

const BOGOTA_TZ = 'America/Bogota';
const timeFormat = new Intl.DateTimeFormat('es-CO', {
  timeZone: BOGOTA_TZ,
  hour: 'numeric',
  minute: '2-digit',
});
const dayFormat = new Intl.DateTimeFormat('es-CO', {
  timeZone: BOGOTA_TZ,
  day: 'numeric',
  month: 'short',
});
const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: BOGOTA_TZ });

/** "3:41 p. m." today, "7 dic, 3:41 p. m." on another day. */
export function formatChatTime(iso: string, nowMs = Date.now()): string {
  const date = new Date(iso);
  const time = timeFormat.format(date);
  return dayKey.format(date) === dayKey.format(new Date(nowMs))
    ? time
    : `${dayFormat.format(date)}, ${time}`;
}

export function customerLabel(session: Pick<ChatSession, 'customerName'>): string {
  return session.customerName ?? CHATS_MESSAGES.unknownCustomer;
}

/** "+57 300 123 4567" for Colombian numbers; others as "+<digits>". */
export function formatPhone(phone: string): string {
  const match = /^57(\d{3})(\d{3})(\d{4})$/.exec(phone);
  return match ? `+57 ${match[1]} ${match[2]} ${match[3]}` : `+${phone}`;
}

/** One-line preview for the list: no WhatsApp marks, no bot notes. */
export function messageText(message: Pick<ChatMessage, 'text' | 'mediaType'>): string {
  if (message.mediaType) return CHATS_MESSAGES.attachment(message.mediaType);
  const { body, extra } = parseMessage(message.text);
  if (!body && extra?.kind === 'cart') return '🛒 Envió su carrito';
  return body.replace(/[*_~]/g, '').replace(/\s+/g, ' ').trim();
}

const dayLabelFormat = new Intl.DateTimeFormat('es-CO', {
  timeZone: BOGOTA_TZ,
  weekday: 'long',
  day: 'numeric',
  month: 'short',
});

/** Bogota calendar day, to group messages under "Hoy", "Ayer" or the date. */
export function chatDayKey(iso: string): string {
  return dayKey.format(new Date(iso));
}

export function formatDayLabel(iso: string, nowMs = Date.now()): string {
  const key = chatDayKey(iso);
  if (key === dayKey.format(new Date(nowMs))) return 'Hoy';
  if (key === dayKey.format(new Date(nowMs - 24 * 60 * 60_000))) return 'Ayer';
  const label = dayLabelFormat.format(new Date(iso));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Bubble time only ("3:41 p. m."): the day is in the separator above. */
export function formatBubbleTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

/** Who wrote it, as shown above a bubble and in the list preview. */
export function authorLabel(message: Pick<ChatMessage, 'author' | 'authorName'>): string {
  if (message.author === 'customer') return CHATS_MESSAGES.customer;
  if (message.author === 'staff') return message.authorName ?? CHATS_MESSAGES.you;
  return CHATS_MESSAGES.bot;
}
