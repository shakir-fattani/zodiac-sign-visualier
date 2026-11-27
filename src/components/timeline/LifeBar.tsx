import { useEffect, useRef, useState, type Dispatch, type PointerEvent, type RefObject } from 'react';
import { useCanvasColors } from '../../hooks/useCanvasColors';
import { useElementWidth } from '../../hooks/useElementWidth';
import { prefersReducedMotion } from '../../hooks/usePlayback';
import { flingDone, flingInterrupted, flingStep, pushSample, releaseVelocity, type PointerSample } from '../../lib/fling';
import { MS } from '../../lib/timeScale';
import type { MomentAction, MomentState } from '../../state/momentReducer';
import { drawLifeBar, LIFE_PAD, lifeTime } from './drawLifeBar';
import { makeHatch, sizedContext } from './drawTrack';

/** Props for {@link LifeBar}. */
export interface LifeBarProps {
  state: MomentState;
  dispatch: Dispatch<MomentAction>;
  nowMs: number;
  pins: readonly { ms: number; glyph: string }[];
  ageZeroLabel: string;
  onInteract: () => void;
}

const HEIGHT = 64;

/** Coasts the cursor across the lifetime after a flick on the bar (decaying velocity, one update per frame). */
function flingLifeBar(pxPerS: number, width: number, live: RefObject<MomentState>, raf: RefObject<number>, dispatch: Dispatch<MomentAction>): void {
  if (prefersReducedMotion()) return;
  const b = live.current.bounds;
  cancelAnimationFrame(raf.current);
  let raw = live.current.cursorMs;
  let v = (pxPerS / (width - 2 * LIFE_PAD)) * (b.maxMs - b.minMs) * 0.5;
  let last = performance.now();
  const step = (now: number): void => {
    const s = flingStep(v, (now - last) / 1000);
    last = now;
    v = s.velocity;
    const cur = live.current;
    if (flingInterrupted(cur.cursorMs, raw, cur.view.spanMs)) {
      raf.current = 0;
      return;
    }
    raw = Math.min(cur.bounds.maxMs, Math.max(cur.bounds.minMs, raw + s.delta));
    const done = flingDone(v, MS.month) || raw <= cur.bounds.minMs || raw >= cur.bounds.maxMs;
    dispatch({ type: 'centerOn', t: raw });
    // Land on the birth wall-clock time, like every other cursor move.
    if (done) dispatch({ type: 'setCursor', t: raw });
    raf.current = done ? 0 : requestAnimationFrame(step);
  };
  raf.current = requestAnimationFrame(step);
}

/** Tap / drag anywhere on the bar (one rAF-batched update per frame) and flick to coast. */
function useLifeBarDrag(state: MomentState, dispatch: Dispatch<MomentAction>, width: number, onInteract: () => void) {
  const [dragging, setDragging] = useState(false);
  const samples = useRef<PointerSample[]>([]);
  const raf = useRef(0);
  const pendingX = useRef(0);
  const live = useRef(state);
  live.current = state;
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const travel = (x: number): void => {
    pendingX.current = x;
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      const cur = live.current;
      const target = lifeTime(pendingX.current, width, cur.bounds);
      dispatch({ type: 'setView', view: { startMs: target - cur.view.spanMs / 2, spanMs: cur.view.spanMs } });
      dispatch({ type: 'setCursor', t: target });
    });
  };
  const fling = (pxPerS: number): void => flingLifeBar(pxPerS, width, live, raf, dispatch);
  const localX = (e: PointerEvent<HTMLCanvasElement>): number => e.clientX - e.currentTarget.getBoundingClientRect().left;
  return {
    dragging,
    bind: {
      onPointerDown: (e: PointerEvent<HTMLCanvasElement>) => {
        cancelAnimationFrame(raf.current);
        raf.current = 0;
        e.currentTarget.setPointerCapture(e.pointerId);
        onInteract();
        setDragging(true);
        samples.current = [{ t: performance.now(), x: localX(e) }];
        travel(localX(e));
      },
      onPointerMove: (e: PointerEvent<HTMLCanvasElement>) => {
        if (!dragging) return;
        samples.current = pushSample(samples.current, { t: performance.now(), x: localX(e) });
        travel(localX(e));
      },
      onPointerUp: () => {
        setDragging(false);
        const vx = releaseVelocity(samples.current, performance.now());
        if (Math.abs(vx) > 150) fling(vx);
      },
      onPointerCancel: () => setDragging(false),
    },
  };
}

/** The 100-year life bar: tap or drag the gold knob anywhere in your life; a flick coasts with momentum. */
export function LifeBar({ state, dispatch, nowMs, pins, ageZeroLabel, onInteract }: LifeBarProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const width = useElementWidth(hostRef, 300);
  const colors = useCanvasColors(hostRef);
  const drag = useLifeBarDrag(state, dispatch, width, onInteract);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas ? sizedContext(canvas, width, HEIGHT) : null;
    if (!ctx) return;
    ctx.clearRect(0, 0, width, HEIGHT);
    drawLifeBar(ctx, { W: width, H: HEIGHT, bounds: state.bounds, birthMs: state.birthMs, yearMs: MS.year, view: state.view, cursorMs: state.cursorMs, nowMs, colors, hatch: makeHatch(ctx, colors.accent2), pins, dragging: drag.dragging, ageZeroLabel });
  }, [width, state.bounds, state.birthMs, state.view, state.cursorMs, nowMs, colors, pins, drag.dragging, ageZeroLabel]);

  return (
    <div ref={hostRef} className="life-bar" aria-hidden="true">
      <canvas ref={canvasRef} style={{ height: HEIGHT }} {...drag.bind} />
    </div>
  );
}
