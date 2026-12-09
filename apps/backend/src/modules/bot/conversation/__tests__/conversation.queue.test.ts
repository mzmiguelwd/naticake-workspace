import { afterEach, describe, expect, it, vi } from 'vitest';

import { BurstDebouncer, PhoneQueue } from '../conversation.queue.js';

afterEach(() => {
  vi.useRealTimers();
});

const deferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

describe('PhoneQueue', () => {
  it('runs tasks for the same key in order, one at a time', async () => {
    const queue = new PhoneQueue();
    const order: string[] = [];
    const gate = deferred();

    const first = queue.run('573001', async () => {
      await gate.promise;
      order.push('first');
    });
    const second = queue.run('573001', async () => {
      order.push('second');
    });

    await Promise.resolve();
    expect(order).toEqual([]);

    gate.resolve();
    await Promise.all([first, second]);
    expect(order).toEqual(['first', 'second']);
  });

  it('runs different keys in parallel', async () => {
    const queue = new PhoneQueue();
    const gate = deferred();
    const done: string[] = [];

    const slow = queue.run('a', async () => {
      await gate.promise;
      done.push('a');
    });
    await queue.run('b', async () => {
      done.push('b');
    });

    expect(done).toEqual(['b']);
    gate.resolve();
    await slow;
  });

  it('keeps going after a failed task and cleans up idle keys', async () => {
    const queue = new PhoneQueue();

    await expect(queue.run('a', () => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    await expect(queue.run('a', async () => 'ok')).resolves.toBe('ok');

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(queue.size).toBe(0);
  });
});

describe('BurstDebouncer', () => {
  it('fires once, after the delay since the last call', () => {
    vi.useFakeTimers();
    const fire = vi.fn();
    const debouncer = new BurstDebouncer(2000, fire);

    debouncer.schedule('s1');
    vi.advanceTimersByTime(1500);
    debouncer.schedule('s1');
    vi.advanceTimersByTime(1500);
    expect(fire).not.toHaveBeenCalled();

    vi.advanceTimersByTime(500);
    expect(fire).toHaveBeenCalledTimes(1);
    expect(fire).toHaveBeenCalledWith('s1');
  });

  it('keeps independent timers per key and can be cleared', () => {
    vi.useFakeTimers();
    const fire = vi.fn();
    const debouncer = new BurstDebouncer(2000, fire);

    debouncer.schedule('s1');
    debouncer.schedule('s2');
    expect(debouncer.pending).toBe(2);

    debouncer.clear();
    vi.advanceTimersByTime(5000);
    expect(fire).not.toHaveBeenCalled();
  });
});
