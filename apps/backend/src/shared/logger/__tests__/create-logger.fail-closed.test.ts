import { expect, it, vi } from 'vitest';

// Force the sanitizer to throw so the fail-closed branch of createLogger runs.
vi.mock('../mask.js', () => ({
  sanitizeLogValue: () => {
    throw new Error('sanitizer failure');
  },
}));

const { createLogger } = await import('../create-logger.js');

it('emits a generic record, never the original line, when sanitization fails', () => {
  const lines: string[] = [];
  const logger = createLogger({
    level: 'info',
    destination: {
      write: (chunk: string) => {
        lines.push(chunk);
      },
    },
  });

  logger.info({ password: 'synthetic-secret', phone: '573001234567' }, 'order received');

  const output = lines.join('');
  expect(output).not.toContain('synthetic-secret');
  expect(output).not.toContain('573001234567');
  expect(output).not.toContain('order received');
  expect(JSON.parse(output)).toEqual({ level: 50, msg: 'Log record could not be sanitized' });
});
