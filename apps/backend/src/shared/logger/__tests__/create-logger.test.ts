import { describe, expect, it } from 'vitest';

import { createLogger } from '../create-logger.js';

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

describe('complete serialized records', () => {
  it('protects messages, interpolation, errors, causes and child bindings', () => {
    const { logger, output } = capture();
    const child = logger.child({
      context: { user: { password: 'synthetic-password' } },
      phone: '573001234567',
    });
    child.info('customer %s', '+57 300 123 4567');
    child.error(new Error('phone 573001234567', { cause: new Error('cause 573001234567') }));
    child.error({ err: new Error('phone 573001234567'), token: 'synthetic-token' }, 'failed');
    const raw = output();
    expect(raw).not.toContain('573001234567');
    expect(raw).not.toContain('+57 300 123 4567');
    expect(raw).not.toContain('synthetic-password');
    expect(raw).not.toContain('synthetic-token');
    const records = raw
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    expect(records).toHaveLength(3);
    expect(records[0].msg).toContain('********4567');
    expect(records[1].err.type).toBe('Error');
    expect(records[1].err.stack).toContain('Error:');
    expect(records[1].err.stack).toContain('cause');
    expect(records[2].err.message).toContain('********4567');
  });
  it('protects structured credentials, bodies and numeric bindings', () => {
    const { logger, output } = capture();
    logger.child({ requestId: '573001234567' }).info(
      {
        nested: { credentials: { api_key: 'synthetic-key', access_token: 'synthetic-access' } },
        body: { arbitrary: 'synthetic-body' },
        headers: { 'set-cookie': 'synthetic-cookie' },
      },
      'event',
    );
    for (const value of [
      '573001234567',
      'synthetic-key',
      'synthetic-access',
      'synthetic-body',
      'synthetic-cookie',
    ])
      expect(output()).not.toContain(value);
    expect(JSON.parse(output()).msg).toBe('event');
  });

  it('preserves technical text and drops phone-keyed entries in the emitted JSON', () => {
    const { logger, output } = capture();
    const technical =
      '2026-10-23 16:30:00 order 123456789012 id b31f63b2-44ec-4f18-a282-573001234567';
    logger
      .child({ directory: { '573001234567': 'synthetic-private' } })
      .info({ technical }, 'Call +57 300 123 4567');
    const record = JSON.parse(output());
    expect(record.technical).toBe(technical);
    expect(record.directory).toEqual({});
    expect(record.msg).toBe('Call ********4567');
    expect(output()).not.toContain('synthetic-private');
  });
});
