import { useCallback, useEffect, useRef, type Dispatch } from 'react';
import type { MomentAction } from '../state/momentReducer';
import { prefersReducedMotion } from './usePlayback';

/** Default jump duration. */
export const TWEEN_MS = 900;

/** Cubic ease-in-out. */
export function easeInOutCubic(p: number): number {
  return p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
}

/**
 * Eased jumps of the shared cursor (one `centerOn` per animation frame, landing exactly on the target). Under
 * prefers-reduced-motion the jump is instant.
 */
export function useMomentTween(cursorMs: number, dispatch: Dispatch<MomentAction>): { tweenTo: (target: number, durationMs?: number) => void; cancel: () => void } {
  const cursorRef = useRef(cursorMs);
  cursorRef.current = cursorMs;
  const frame = useRef(0);

  const cancel = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  }, []);

  const tweenTo = useCallback(
    (target: number, durationMs = TWEEN_MS) => {
      cancel();
      const from = cursorRef.current;
      if (prefersReducedMotion() || Math.abs(target - from) < 60_000) {
        dispatch({ type: 'centerOn', t: target });
        return;
      }
      const t0 = performance.now();
      const step = (now: number): void => {
        const p = Math.min(1, (now - t0) / durationMs);
        dispatch({ type: 'centerOn', t: p >= 1 ? target : from + (target - from) * easeInOutCubic(p) });
        frame.current = p < 1 ? requestAnimationFrame(step) : 0;
      };
      frame.current = requestAnimationFrame(step);
    },
    [cancel, dispatch],
  );

  useEffect(() => cancel, [cancel]);
  return { tweenTo, cancel };
}
