import { useEffect } from 'react';
import type { Dispatch } from 'react';
import type { MomentAction } from '../state/momentReducer';

const REDUCED_MOTION_STEP_MS = 1000;

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Drives playback while `playing`: one tick per animation frame, or — under prefers-reduced-motion — one discrete
 * one-second step per second.
 */
export function usePlayback(playing: boolean, dispatch: Dispatch<MomentAction>): void {
  useEffect(() => {
    if (!playing) return undefined;
    if (prefersReducedMotion()) {
      const id = window.setInterval(() => dispatch({ type: 'tick', elapsedMs: REDUCED_MOTION_STEP_MS }), REDUCED_MOTION_STEP_MS);
      return () => window.clearInterval(id);
    }
    let frame = 0;
    let last = performance.now();
    const loop = (now: number): void => {
      dispatch({ type: 'tick', elapsedMs: now - last });
      last = now;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [playing, dispatch]);
}
