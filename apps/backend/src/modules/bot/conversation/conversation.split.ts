import { BOT_LIMITS } from '../bot.constants.js';

/**
 * Splits a long reply into WhatsApp-sized chunks (RF-HU20-3), preferring paragraph breaks,
 * then line breaks, then spaces, so a menu is never cut in the middle of a product.
 */
export function splitOutboundText(
  text: string,
  maxLength: number = BOT_LIMITS.outboundChunkMax,
): string[] {
  const chunks: string[] = [];
  let rest = text.trim();

  while (rest.length > maxLength) {
    const window = rest.slice(0, maxLength + 1);
    const cut = [
      window.lastIndexOf('\n\n'),
      window.lastIndexOf('\n'),
      window.lastIndexOf(' '),
    ].find((index) => index > maxLength / 2);
    const end = cut ?? maxLength;

    chunks.push(rest.slice(0, end).trim());
    rest = rest.slice(end).trim();
  }

  if (rest.length > 0) chunks.push(rest);
  return chunks;
}
