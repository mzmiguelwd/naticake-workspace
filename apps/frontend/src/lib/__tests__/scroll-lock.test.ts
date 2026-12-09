// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest';

import { lockBodyScroll } from '../scroll-lock';

afterEach(() => {
  document.body.style.overflow = '';
});

describe('lockBodyScroll', () => {
  it('keeps the page locked until the last overlay closes, in any order', () => {
    const releasePanel = lockBodyScroll();
    const releaseDialog = lockBodyScroll();

    releasePanel();
    expect(document.body.style.overflow).toBe('hidden');

    releaseDialog();
    expect(document.body.style.overflow).toBe('');
  });

  it('ignores a second release of the same lock', () => {
    const releaseA = lockBodyScroll();
    const releaseB = lockBodyScroll();

    releaseA();
    releaseA();
    expect(document.body.style.overflow).toBe('hidden');

    releaseB();
    expect(document.body.style.overflow).toBe('');
  });
});
