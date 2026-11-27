import { useCallback, useEffect, useRef, useState, type Dispatch, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { prefersReducedMotion } from '../../hooks/usePlayback';
import { flingDone, flingInterrupted, flingStep } from '../../lib/fling';
import { clampView, xToTime } from '../../lib/timeScale';
import type { MomentAction, MomentState } from '../../state/momentReducer';
import { newGestureRecord, onTrackDoubleClick, onTrackDown, onTrackMove, onTrackUp, wheelAction, type PointerContext, type TrackMode } from './trackPointer';

/** Dependencies of {@link useTrackGestures}. */
export interface TrackGestureOptions {
  state: MomentState;
  dispatch: Dispatch<MomentAction>;
  width: number;
  /** Called on the first interaction (hides the hint) and to stop playback / tweens. */
  onInteract: () => void;
}

/** What the track needs from its gestures. */
export interface TrackGestures {
  bind: {
    onPointerDown: (e: ReactPointerEvent<HTMLCanvasElement>) => void;
    onPointerMove: (e: ReactPointerEvent<HTMLCanvasElement>) => void;
    onPointerUp: (e: ReactPointerEvent<HTMLCanvasElement>) => void;
    onPointerCancel: (e: ReactPointerEvent<HTMLCanvasElement>) => void;
    onDoubleClick: (e: { clientX: number }) => void;
  };
  dragging: boolean;
  mode: TrackMode;
}

const EDGE_PX = 36;

/** Dispatches at most one action per animation frame (the latest wins), so the sky is computed once per frame. */
function useFrameQueue(dispatch: () => Dispatch<MomentAction>): (a: MomentAction) => void {
  const raf = useRef(0);
  const pending = useRef<MomentAction | null>(null);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return useCallback(
    (action: MomentAction) => {
      pending.current = action;
      if (raf.current) return;
      raf.current = requestAnimationFrame(() => {
        raf.current = 0;
        const a = pending.current;
        pending.current = null;
        if (a) dispatch()(a);
      });
    },
    [dispatch],
  );
}

/** rAF loops for edge auto-pan (knob held at an edge) and momentum flings. */
function useTrackLoops(live: RefObject<TrackGestureOptions>, lastX: () => number, mode: () => TrackMode, queue: (a: MomentAction) => void) {
  const loop = useRef(0);
  const stopLoop = useCallback(() => {
    cancelAnimationFrame(loop.current);
    loop.current = 0;
  }, []);
  const startEdgeLoop = useCallback(() => {
    stopLoop();
    const step = (): void => {
      if (mode() !== 'scrub') return;
      const { state, width } = live.current;
      const x = lastX();
      const dir = x > width - EDGE_PX ? (x - (width - EDGE_PX)) / EDGE_PX : x < EDGE_PX ? -(EDGE_PX - x) / EDGE_PX : 0;
      if (dir !== 0) {
        const view = clampView({ startMs: state.view.startMs + dir * state.view.spanMs * 0.025, spanMs: state.view.spanMs }, state.bounds);
        queue({ type: 'moveTape', t: xToTime(Math.min(width, Math.max(0, x)), view, width), view });
      }
      loop.current = requestAnimationFrame(step);
    };
    loop.current = requestAnimationFrame(step);
  }, [live, lastX, mode, queue, stopLoop]);
  const startFling = useCallback(
    (velocityMsPerS: number, tape: boolean) => {
      stopLoop();
      if (prefersReducedMotion()) return;
      let v = velocityMsPerS;
      let last = performance.now();
      // Integrate an unsnapped position: adding small deltas to the day-snapped cursor would snap back every frame.
      let raw = live.current.state.cursorMs;
      const step = (now: number): void => {
        const { state } = live.current;
        if (flingInterrupted(state.cursorMs, raw, state.view.spanMs)) {
          loop.current = 0;
          return;
        }
        const s = flingStep(v, (now - last) / 1000);
        last = now;
        v = s.velocity;
        raw += s.delta;
        const t = raw;
        queue(tape ? { type: 'moveTape', t, view: clampView({ startMs: state.view.startMs + s.delta, spanMs: state.view.spanMs }, state.bounds) } : { type: 'setCursor', t });
        const atEdge = t <= state.bounds.minMs || t >= state.bounds.maxMs;
        loop.current = flingDone(v, state.view.spanMs * 0.04) || atEdge ? 0 : requestAnimationFrame(step);
      };
      loop.current = requestAnimationFrame(step);
    },
    [live, queue, stopLoop],
  );
  useEffect(() => stopLoop, [stopLoop]);
  return { stopLoop, startEdgeLoop, startFling };
}

/**
 * Timeline gestures: grab the knob to scrub, grab the tape to move time under it, flick for momentum, tap to place the
 * cursor, hold the knob at an edge to keep travelling, pinch or Ctrl/⌘-wheel to zoom at the pointer, wheel to pan.
 */
export function useTrackGestures(canvasRef: RefObject<HTMLCanvasElement | null>, opts: TrackGestureOptions): TrackGestures {
  const live = useRef(opts);
  live.current = opts;
  const [mode, setModeState] = useState<TrackMode>('idle');
  const g = useRef(newGestureRecord(opts.state));
  const queue = useFrameQueue(useCallback(() => live.current.dispatch, []));
  const loops = useTrackLoops(live, useCallback(() => g.current.lastX, []), useCallback(() => g.current.mode, []), queue);
  const ctx: PointerContext = {
    g: g.current,
    state: () => live.current.state,
    width: () => live.current.width,
    queue,
    setMode: (m) => {
      g.current.mode = m;
      setModeState(m);
    },
    onInteract: () => live.current.onInteract(),
    ...loops,
    localX: (e) => e.clientX - (canvasRef.current?.getBoundingClientRect().left ?? 0),
  };
  useWheel(canvasRef, live, queue);
  const up = (e: ReactPointerEvent<HTMLCanvasElement>): void => onTrackUp(ctx, e);
  return {
    bind: { onPointerDown: (e) => onTrackDown(ctx, e), onPointerMove: (e) => onTrackMove(ctx, e), onPointerUp: up, onPointerCancel: up, onDoubleClick: (e) => onTrackDoubleClick(ctx, e) },
    dragging: mode === 'scrub' || mode === 'tape',
    mode,
  };
}

/** Non-passive wheel listener (so the page doesn't scroll while the track pans or zooms). */
function useWheel(canvasRef: RefObject<HTMLCanvasElement | null>, live: RefObject<TrackGestureOptions>, queue: (a: MomentAction) => void): void {
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return undefined;
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      const { state, width, onInteract } = live.current;
      onInteract();
      queue(wheelAction(e, e.clientX - el.getBoundingClientRect().left, state, width));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [canvasRef, live, queue]);
}
