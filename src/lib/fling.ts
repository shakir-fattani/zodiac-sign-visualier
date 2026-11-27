/** Momentum for timeline drags: velocity from recent pointer samples, then exponential decay. */

/** A pointer sample: time (ms) and x (px). */
export interface PointerSample {
  t: number;
  x: number;
}

/** Only samples this recent count towards the release velocity. */
export const VELOCITY_WINDOW_MS = 110;
/** Decay rate per second. */
export const FLING_DECAY_PER_S = 3.2;
/** Longest frame step fed to the integrator, so a stalled tab cannot throw time far. */
export const MAX_FLING_STEP_S = 0.05;

/** Release velocity in px/s from the samples within the last {@link VELOCITY_WINDOW_MS} before `nowMs`. */
export function releaseVelocity(samples: readonly PointerSample[], nowMs: number): number {
  const recent = samples.filter((s) => nowMs - s.t < VELOCITY_WINDOW_MS);
  const a = recent[0];
  const b = recent[recent.length - 1];
  if (!a || !b || b.t <= a.t) return 0;
  return ((b.x - a.x) / (b.t - a.t)) * 1000;
}

/** Adds a sample, keeping the last 12. */
export function pushSample(samples: readonly PointerSample[], sample: PointerSample): PointerSample[] {
  return [...samples.slice(-11), sample];
}

/** One integration step: how far to move (in the velocity's units × s) and the decayed velocity. */
export function flingStep(velocity: number, dtSeconds: number): { delta: number; velocity: number } {
  const dt = Math.min(Math.max(0, dtSeconds), MAX_FLING_STEP_S);
  return { delta: velocity * dt, velocity: velocity * Math.exp(-FLING_DECAY_PER_S * dt) };
}

/**
 * True when something else moved the cursor during a fling (a jump, a key, playback): the observed cursor is further
 * from where the fling last put it than the snapping can explain.
 */
export function flingInterrupted(observedMs: number, expectedMs: number, spanMs: number): boolean {
  return Math.abs(observedMs - expectedMs) > Math.max(2 * 86_400_000, spanMs * 0.05);
}

/** A fling stops once it is slower than `minSpeed` (same units as velocity). */
export function flingDone(velocity: number, minSpeed: number): boolean {
  return Math.abs(velocity) < minSpeed;
}
