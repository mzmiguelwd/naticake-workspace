import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('debounce timing logic (300ms)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('delays execution by exactly 300ms', () => {
    const callback = vi.fn();
    const delay = 300;

    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const trigger = (val: string) => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => callback(val), delay);
    };

    trigger('57300');

    // At 299ms, should not have fired yet
    vi.advanceTimersByTime(299);
    expect(callback).not.toHaveBeenCalled();

    // At 300ms, should fire
    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('57300');
  });

  it('cancels pending execution if new input arrives before 300ms', () => {
    const callback = vi.fn();
    const delay = 300;

    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const trigger = (val: string) => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => callback(val), delay);
    };

    trigger('57');
    vi.advanceTimersByTime(200); // 200ms elapsed
    expect(callback).not.toHaveBeenCalled();

    // User keeps typing before 300ms debounce finishes
    trigger('57300');
    vi.advanceTimersByTime(200); // 200ms after second keystroke (400ms total)
    expect(callback).not.toHaveBeenCalled();

    // 100ms later (300ms after second keystroke)
    vi.advanceTimersByTime(100);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('57300');
  });
});
