import { describe, expect, it } from 'vitest';

import { resolveDestination } from '../auth.utils';

const FALLBACK = '/pos';
const from = (pathname: unknown, search?: unknown) => ({ from: { pathname, search } });

describe('resolveDestination', () => {
  it('returns the page the user came from, with its query string', () => {
    expect(resolveDestination(from('/users', '?page=2'), FALLBACK)).toBe('/users?page=2');
  });

  it.each([
    ['no state', null],
    ['no origin', {}],
    ['the root', from('/')],
    ['the login page', from('/login')],
    ['an external URL', from('https://evil.example')],
    ['a protocol-relative URL', from('//evil.example')],
    ['a backslash path', from('/\\evil.example')],
    ['a non-string path', from(42)],
  ])('falls back for %s', (_label, state) => {
    expect(resolveDestination(state, FALLBACK)).toBe(FALLBACK);
  });

  it('ignores a non-string query string', () => {
    expect(resolveDestination(from('/users', 5), FALLBACK)).toBe('/users');
  });
});
