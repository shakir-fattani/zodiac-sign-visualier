/** Returns a debounced wrapper; the latest call wins after `waitMs`. */
export function debounce<T extends unknown[]>(fn: (...args: T) => void, waitMs: number): (...args: T) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: T) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), waitMs);
  };
}

/** A minimum-interval gate for outgoing requests. */
export interface RateLimiter {
  /** True when a call may run now. */
  canRun: () => boolean;
  /** Milliseconds until the next call may run (0 when allowed now). */
  msUntilReady: () => number;
  /** Records that a call ran now. */
  markRan: () => void;
}

/** Enforces a minimum interval between async calls. */
export function createRateLimiter(minIntervalMs: number, now: () => number = Date.now): RateLimiter {
  let last = -Infinity;
  const msUntilReady = (): number => Math.max(0, last + minIntervalMs - now());
  return {
    canRun: () => msUntilReady() === 0,
    msUntilReady,
    markRan: () => {
      last = now();
    },
  };
}