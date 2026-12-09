/**
 * In-process scheduling for the bot (a single Render instance runs the API).
 * - `PhoneQueue` runs tasks for the same phone one after another, and different phones in
 *   parallel (RF-HT15-1), so a customer's messages are never processed out of order.
 * - `BurstDebouncer` waits until a customer stops typing before answering (RF-HT15-2).
 * If the API is ever scaled to several instances, swap these for pg-boss (HT-13).
 */

export class PhoneQueue {
  private readonly tails = new Map<string, Promise<void>>();

  /** Runs `task` after every task already queued for `key`. Failures never block the queue. */
  run<T>(key: string, task: () => Promise<T>): Promise<T> {
    const previous = this.tails.get(key) ?? Promise.resolve();
    const result = previous.then(task, task);
    const tail = result.then(
      () => undefined,
      () => undefined,
    );

    this.tails.set(key, tail);
    void tail.then(() => {
      if (this.tails.get(key) === tail) this.tails.delete(key);
    });

    return result;
  }

  get size(): number {
    return this.tails.size;
  }
}

export class BurstDebouncer {
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(
    private readonly delayMs: number,
    private readonly fire: (key: string) => void,
  ) {}

  /** (Re)starts the timer for `key`; `fire` runs once, `delayMs` after the last call. */
  schedule(key: string): void {
    const existing = this.timers.get(key);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      this.timers.delete(key);
      this.fire(key);
    }, this.delayMs);
    timer.unref?.();

    this.timers.set(key, timer);
  }

  /** Cancels every pending timer (graceful shutdown and tests). */
  clear(): void {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
  }

  get pending(): number {
    return this.timers.size;
  }
}
