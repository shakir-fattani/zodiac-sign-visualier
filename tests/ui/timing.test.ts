import { describe, expect, it, vi } from 'vitest';
import { createRateLimiter, debounce } from '../../src/lib/timing';

describe('timing helpers', () => {
  it('debounces calls', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 200);
    debounced('a');
    debounced('b');
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('b');
    vi.useRealTimers();
  });

  it('rate limits', () => {
    const limiter = createRateLimiter(1000);
    limiter.markRan();
    expect(limiter.canRun()).toBe(false);
  });

  it('reports how long to wait instead of dropping the call', () => {
    let clock = 10_000;
    const limiter = createRateLimiter(1000, () => clock);
    expect(limiter.msUntilReady()).toBe(0);
    limiter.markRan();
    clock += 400;
    expect(limiter.msUntilReady()).toBe(600);
    clock += 600;
    expect(limiter.canRun()).toBe(true);
  });
});