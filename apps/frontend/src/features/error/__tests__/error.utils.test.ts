import { describe, expect, it } from 'vitest';

import { CHUNK_RELOAD_COOLDOWN_MS } from '../error.constants';
import { canAutoReload, isChunkLoadError } from '../error.utils';

describe('isChunkLoadError', () => {
  it('recognizes a missing screen file in Chrome, Safari and Firefox', () => {
    expect(
      isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /a.js')),
    ).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('error loading dynamically imported module'))).toBe(true);
  });

  it('ignores any other error', () => {
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
    expect(isChunkLoadError({ status: 404 })).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });
});

describe('canAutoReload', () => {
  it('reloads the first time and again only after the cooldown', () => {
    const now = 1_000_000;
    expect(canAutoReload(null, now)).toBe(true);
    expect(canAutoReload(now - 1_000, now)).toBe(false);
    expect(canAutoReload(now - CHUNK_RELOAD_COOLDOWN_MS - 1, now)).toBe(true);
  });
});
