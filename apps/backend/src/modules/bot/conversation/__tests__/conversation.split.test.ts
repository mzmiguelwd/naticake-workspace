import { describe, expect, it } from 'vitest';

import { splitOutboundText } from '../conversation.split.js';

describe('splitOutboundText', () => {
  it('keeps short replies in a single message', () => {
    expect(splitOutboundText('  Hola  ')).toEqual(['Hola']);
  });

  it('splits at paragraph breaks before the limit', () => {
    const paragraph = 'a'.repeat(30);
    const chunks = splitOutboundText(`${paragraph}\n\n${paragraph}\n\n${paragraph}`, 70);

    expect(chunks).toEqual([`${paragraph}\n\n${paragraph}`, paragraph]);
  });

  it('never returns a chunk longer than the limit', () => {
    const text = Array.from({ length: 200 }, (_, i) => `palabra${i}`).join(' ');
    const chunks = splitOutboundText(text, 100);

    expect(chunks.every((chunk) => chunk.length <= 100)).toBe(true);
    expect(chunks.join(' ')).toBe(text);
  });

  it('hard-cuts a single word longer than the limit', () => {
    expect(splitOutboundText('x'.repeat(25), 10)).toEqual([
      'x'.repeat(10),
      'x'.repeat(10),
      'x'.repeat(5),
    ]);
  });
});
