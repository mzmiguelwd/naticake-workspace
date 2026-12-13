import { describe, expect, it } from 'vitest';

import { formatWhatsAppText, parseMessage } from '../chats.format';

describe('chats.format', () => {
  it('reads WhatsApp styles and keeps links whole (an "_" in a URL is not italic)', () => {
    expect(formatWhatsAppText('¡Pedido *#7* listo! Paga: https://x.test/pay_123_abc')).toEqual([
      { kind: 'text', value: '¡Pedido ' },
      { kind: 'bold', value: '#7' },
      { kind: 'text', value: ' listo! Paga: ' },
      { kind: 'link', value: 'https://x.test/pay_123_abc' },
    ]);
    expect(formatWhatsAppText('_ojo_ ~antes~')).toEqual([
      { kind: 'italic', value: 'ojo' },
      { kind: 'text', value: ' ' },
      { kind: 'strike', value: 'antes' },
    ]);
  });

  it('turns the notes the bot stores into buttons, catalog and cart', () => {
    expect(parseMessage('¿Qué quieres hacer?\n[Opciones: 🍪 Hacer pedido | 📦 Mi pedido]')).toEqual(
      {
        body: '¿Qué quieres hacer?',
        extra: { kind: 'options', items: ['🍪 Hacer pedido', '📦 Mi pedido'] },
      },
    );
    expect(parseMessage('Elige día\n[Lista: Hoy | Mañana]').extra).toEqual({
      kind: 'options',
      items: ['Hoy', 'Mañana'],
    });
    expect(parseMessage('Menú\n[Catálogo con 3 productos]').extra).toEqual({
      kind: 'catalog',
      count: 3,
    });
    expect(parseMessage('[Carrito del catálogo: 1 × a, 2 × b]')).toEqual({
      body: '',
      extra: { kind: 'cart', lines: 2, units: 3 },
    });
    expect(parseMessage('Hola')).toEqual({ body: 'Hola', extra: null });
  });
});
