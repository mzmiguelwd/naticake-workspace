/** Longest name kept for an order (the customer record allows more; this keeps it readable). */
export const MAX_CUSTOMER_NAME_LENGTH = 60;

/** WhatsApp button titles hold at most 20 characters ("Usar " takes 5). */
const MAX_BUTTON_NAME_LENGTH = 15;

const LETTER = /\p{L}/gu;

/** A name a person could be called by: at least two letters ("." or "🌸" are not). */
export function isLikelyName(value: string | null | undefined): value is string {
  if (!value) return false;
  return (value.match(LETTER) ?? []).length >= 2;
}

/** Most names have up to four or five words; longer text is a message, not a name. */
const MAX_NAME_WORDS = 5;

/**
 * Whether typed text answers "¿a nombre de quién?" rather than asking something else
 * ("¿cuánto vale el domicilio?"). Questions go on to the regular handling.
 */
export function looksLikeNameAnswer(text: string): boolean {
  return !text.includes('?') && text.trim().split(/\s+/).length <= MAX_NAME_WORDS;
}

/** Trims, collapses spaces and caps the length; null when it is not a usable name. */
export function normalizeName(value: string): string | null {
  const name = value.replace(/\s+/g, ' ').trim().slice(0, MAX_CUSTOMER_NAME_LENGTH).trim();
  return isLikelyName(name) ? name : null;
}

/** The name as it fits in a button ("Usar Miguel MZ"). */
export function buttonName(name: string): string {
  return name.length <= MAX_BUTTON_NAME_LENGTH
    ? name
    : `${name.slice(0, MAX_BUTTON_NAME_LENGTH - 1).trimEnd()}…`;
}
