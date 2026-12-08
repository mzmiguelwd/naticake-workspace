import { describe, expect, it } from 'vitest';

import { authorLabel, formatChatTime, formatPhone, messageText } from '../chats.utils';

describe('chats.utils', () => {
  it('formats Colombian numbers for reading and leaves others as they are', () => {
    expect(formatPhone('573160408273')).toBe('+57 316 040 8273');
    expect(formatPhone('15556436797')).toBe('+15556436797');
  });

  // Node versions format the day as "7 dic" or "7 de dic" (ICU data), both are fine.
  it('shows only the time today and the day before it otherwise (Bogota)', () => {
    const now = Date.parse('2026-12-08T17:00:00.000Z'); // 12:00 p. m. Bogota
    expect(formatChatTime('2026-12-08T15:30:00.000Z', now)).not.toMatch(/dic/);
    expect(formatChatTime('2026-12-07T15:30:00.000Z', now)).toMatch(/^7 (de )?dic/);
  });

  it('names who wrote each message and describes attachments', () => {
    expect(authorLabel({ author: 'customer', authorName: null })).toBe('Cliente');
    expect(authorLabel({ author: 'bot', authorName: null })).toBe('Asistente');
    expect(authorLabel({ author: 'staff', authorName: 'Ana' })).toBe('Ana');
    expect(messageText({ text: '[imagen]', mediaType: 'image' })).toBe('📷 Imagen');
    expect(messageText({ text: 'Hola', mediaType: null })).toBe('Hola');
  });
});
