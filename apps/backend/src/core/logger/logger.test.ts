import { describe, expect, it } from 'vitest';
import { createLogger } from './logger.js';
import { maskPhone } from './mask.js';

function capture(level = 'info') {
  const lines: string[] = [];
  const logger = createLogger({
    level,
    destination: {
      write: (chunk: string) => {
        lines.push(chunk);
      },
    },
  });
  return { logger, output: () => lines.join('') };
}

describe('maskPhone', () => {
  it('deja visibles solo los últimos 4 dígitos', () => {
    expect(maskPhone('573001234567')).toBe('********4567');
    expect(maskPhone('+57 300 123 4567')).toBe('********4567');
  });
});

describe('createLogger', () => {
  it('enmascara teléfonos en campos conocidos, incluso anidados', () => {
    const { logger, output } = capture();
    logger.info({ customerPhone: '573001234567', cliente: { wa_id: '573009998877' } }, 'pedido recibido');

    expect(output()).toContain('********4567');
    expect(output()).toContain('********8877');
    expect(output()).not.toContain('573001234567');
    expect(output()).not.toContain('573009998877');
  });

  it('enmascara números largos que aparezcan dentro de un texto', () => {
    const { logger, output } = capture();
    logger.info({ detalle: 'escribió el 573001234567 hace un rato' }, 'mensaje');
    expect(output()).not.toContain('573001234567');
    expect(output()).toContain('********4567');
  });

  it('no altera números cortos ni fechas', () => {
    const { logger, output } = capture();
    logger.info({ durationMs: 120, rango: '2026-10-01', orderNumber: 1042 }, 'ok');
    expect(output()).toContain('2026-10-01');
    expect(output()).toContain('1042');
  });

  it('redacta credenciales', () => {
    const { logger, output } = capture();
    logger.info({ req: { headers: { authorization: 'Bearer abc.def.ghi' } }, password: 'secreta' }, 'x');
    expect(output()).not.toContain('Bearer abc.def.ghi');
    expect(output()).not.toContain('secreta');
    expect(output()).toContain('[REDACTED]');
  });

  it('respeta el nivel configurado', () => {
    const { logger, output } = capture('warn');
    logger.info('esto no debe salir');
    expect(output()).toBe('');
  });
});
