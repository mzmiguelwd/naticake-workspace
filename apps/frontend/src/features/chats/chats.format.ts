/**
 * Turns stored WhatsApp text into pieces the inbox can render: *bold*, _italic_, ~strike~,
 * links, and the notes the bot appends to describe interactive messages ("[Opciones: …]").
 */

export type TextPiece =
  | { kind: 'text'; value: string }
  | { kind: 'bold' | 'italic' | 'strike'; value: string }
  | { kind: 'link'; value: string };

export type MessageExtra =
  | { kind: 'options'; items: string[] }
  | { kind: 'catalog'; count: number }
  | { kind: 'cart'; units: number; lines: number };

export interface ParsedMessage {
  body: string;
  extra: MessageExtra | null;
}

const URL_PATTERN = /https?:\/\/[^\s]+/g;
const STYLE_PATTERN = /\*([^*\n]+)\*|_([^_\n]+)_|~([^~\n]+)~/g;
const OPTIONS_PATTERN = /\n?\[(?:Opciones|Lista): ([^\]]+)\]\s*$/;
const CATALOG_PATTERN = /\n?\[Catálogo con (\d+) productos\]\s*$/;
const CART_PATTERN = /^\[Carrito del catálogo: ([^\]]*)\]$/;

/** Separates the text from the note that describes buttons, lists, catalogs or carts. */
export function parseMessage(text: string): ParsedMessage {
  const cart = CART_PATTERN.exec(text.trim());
  if (cart) {
    const quantities = cart[1].split(',').map((line) => Number.parseInt(line, 10) || 0);
    return {
      body: '',
      extra: {
        kind: 'cart',
        lines: quantities.length,
        units: quantities.reduce((sum, quantity) => sum + quantity, 0),
      },
    };
  }

  const options = OPTIONS_PATTERN.exec(text);
  if (options) {
    return {
      body: text.slice(0, options.index).trimEnd(),
      extra: { kind: 'options', items: options[1].split(' | ').map((item) => item.trim()) },
    };
  }

  const catalog = CATALOG_PATTERN.exec(text);
  if (catalog) {
    return {
      body: text.slice(0, catalog.index).trimEnd(),
      extra: { kind: 'catalog', count: Number(catalog[1]) },
    };
  }

  return { body: text, extra: null };
}

function styledPieces(text: string): TextPiece[] {
  const pieces: TextPiece[] = [];
  let cursor = 0;
  for (const match of text.matchAll(STYLE_PATTERN)) {
    const index = match.index;
    if (index > cursor) pieces.push({ kind: 'text', value: text.slice(cursor, index) });
    if (match[1] !== undefined) pieces.push({ kind: 'bold', value: match[1] });
    else if (match[2] !== undefined) pieces.push({ kind: 'italic', value: match[2] });
    else pieces.push({ kind: 'strike', value: match[3] });
    cursor = index + match[0].length;
  }
  if (cursor < text.length) pieces.push({ kind: 'text', value: text.slice(cursor) });
  return pieces;
}

/** Links first (so a "_" inside a URL is not read as italic), then WhatsApp styles. */
export function formatWhatsAppText(text: string): TextPiece[] {
  const pieces: TextPiece[] = [];
  let cursor = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const index = match.index;
    if (index > cursor) pieces.push(...styledPieces(text.slice(cursor, index)));
    pieces.push({ kind: 'link', value: match[0] });
    cursor = index + match[0].length;
  }
  if (cursor < text.length) pieces.push(...styledPieces(text.slice(cursor)));
  return pieces;
}
