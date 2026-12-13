// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePolling } from '../usePolling';

const INTERVAL_MS = 1_000;

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('usePolling', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibility('visible');
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    setVisibility('visible');
  });

  it('loads at once and again on every interval while the page is visible', async () => {
    const load = vi.fn().mockResolvedValue('data');
    renderHook(() => usePolling(load, INTERVAL_MS, 'error'));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(INTERVAL_MS * 2);
    });

    expect(load).toHaveBeenCalledTimes(3);
  });

  it('does not poll while the page is hidden and catches up when it is shown', async () => {
    const load = vi.fn().mockResolvedValue('data');
    renderHook(() => usePolling(load, INTERVAL_MS, 'error'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(load).toHaveBeenCalledTimes(1);

    await act(async () => {
      setVisibility('hidden');
      await vi.advanceTimersByTimeAsync(INTERVAL_MS * 5);
    });
    expect(load).toHaveBeenCalledTimes(1);

    await act(async () => {
      setVisibility('visible');
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('does nothing while load is null', async () => {
    const { result } = renderHook(() => usePolling<string>(null, INTERVAL_MS, 'error'));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(INTERVAL_MS * 3);
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeNull();
  });
});
