import { describe, expect, it } from 'vitest';

import { createLogger } from './create-logger.js';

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

describe('createLogger', () => {
  it('masks phone numbers in known fields, including nested ones', () => {
    const { logger, output } = capture();
    logger.info(
      { customerPhone: '573001234567', customer: { wa_id: '573009998877' } },
      'order received',
    );

    expect(output()).toContain('********4567');
    expect(output()).toContain('********8877');
    expect(output()).not.toContain('573001234567');
    expect(output()).not.toContain('573009998877');
  });

  it('masks long digit runs found inside free text', () => {
    const { logger, output } = capture();
    logger.info({ detail: 'wrote from 573001234567 a while ago' }, 'message');
    expect(output()).not.toContain('573001234567');
    expect(output()).toContain('********4567');
  });

  it('does not alter short numbers or dates', () => {
    const { logger, output } = capture();
    logger.info({ durationMs: 120, range: '2026-10-01', orderNumber: 1042 }, 'ok');
    expect(output()).toContain('2026-10-01');
    expect(output()).toContain('1042');
  });

  it('redacts credentials', () => {
    const { logger, output } = capture();
    logger.info(
      { req: { headers: { authorization: 'Bearer abc.def.ghi' } }, password: 'hunter2-value' },
      'x',
    );
    expect(output()).not.toContain('Bearer abc.def.ghi');
    expect(output()).not.toContain('hunter2-value');
    expect(output()).toContain('[REDACTED]');
  });

  it('redacts cookies and tokens, including one nesting level', () => {
    const { logger, output } = capture();
    logger.info(
      {
        req: { headers: { cookie: 'refresh=cookie-secret-1' } },
        refreshToken: 'refresh-secret-2',
        session: { accessToken: 'access-secret-3' },
      },
      'x',
    );
    expect(output()).not.toContain('cookie-secret-1');
    expect(output()).not.toContain('refresh-secret-2');
    expect(output()).not.toContain('access-secret-3');
  });

  it('respects the configured level', () => {
    const { logger, output } = capture('warn');
    logger.info('this must not be printed');
    expect(output()).toBe('');
  });
});
