import type { PointerEvent as ReactPointerEvent } from 'react';
import { pushSample, releaseVelocity, type PointerSample } from '../../lib/fling';
import { clampView, timeToX, xToTime, zoomAround, type ScaleView } from '../../lib/timeScale';
import type { MomentAction, MomentState } from '../../state/momentReducer';

/** Gesture mode of the track. */
export type TrackMode = 'idle' | 'pending' | 'scrub' | 'tape' | 'pinch';

/** Mutable gesture bookkeeping kept in a ref (pointer positions, start state, samples). */
export interface GestureRecord {
  mode: TrackMode;
  downX: number;
  lastX: number;
  startView: ScaleView;
  startMs: number;
  samples: PointerSample[];
  pointers: Map<number, number>;
  pinch: { dist: number; view: ScaleView; mid: number } | null;
}

/** What the pointer handlers need from the hook. */
export interface PointerContext {
  g: GestureRecord;
  state: () => MomentState;
  width: () => number;
  queue: (a: MomentAction) => void;
  setMode: (m: TrackMode) => void;
  onInteract: () => void;
  startEdgeLoop: () => void;
  startFling: (velocityMsPerS: number, tape: boolean) => void;
  stopLoop: () => void;
  localX: (e: { clientX: number }) => number;
}

const TAP_SLOP_PX = 5;

/** New, empty gesture record. */
export function newGestureRecord(state: MomentState): GestureRecord {
  return { mode: 'idle', downX: 0, lastX: 0, startView: state.view, startMs: state.cursorMs, samples: [], pointers: new Map(), pinch: null };
}

function pinchOf(pointers: Map<number, number>): { a: number; b: number } {
  const xs = [...pointers.values()];
  return { a: xs[0] ?? 0, b: xs[1] ?? 0 };
}

/** Pointer down: start a pinch (second finger), a knob scrub, or a pending tap / tape drag. */
export function onTrackDown(c: PointerContext, e: ReactPointerEvent<HTMLCanvasElement>): void {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  e.currentTarget.setPointerCapture(e.pointerId);
  c.stopLoop();
  c.onInteract();
  const x = c.localX(e);
  const { g } = c;
  g.pointers.set(e.pointerId, x);
  const state = c.state();
  if (g.pointers.size === 2) {
    const { a, b } = pinchOf(g.pointers);
    g.pinch = { dist: Math.abs(a - b) || 1, view: state.view, mid: (a + b) / 2 };
    c.setMode('pinch');
    return;
  }
  Object.assign(g, { downX: x, lastX: x, startView: state.view, startMs: state.cursorMs, samples: [{ t: performance.now(), x }] });
  const nearKnob = Math.abs(x - timeToX(state.cursorMs, state.view, c.width())) <= (e.pointerType === 'mouse' ? 18 : 28);
  c.setMode(nearKnob ? 'scrub' : 'pending');
  if (nearKnob) c.startEdgeLoop();
}

/** Pointer move: pinch-zoom, scrub the knob, or drag the tape (time and view move together). */
export function onTrackMove(c: PointerContext, e: ReactPointerEvent<HTMLCanvasElement>): void {
  const { g } = c;
  if (!g.pointers.has(e.pointerId)) return;
  const x = c.localX(e);
  g.pointers.set(e.pointerId, x);
  g.lastX = x;
  g.samples = pushSample(g.samples, { t: performance.now(), x });
  const state = c.state();
  const width = c.width();
  if (g.mode === 'pinch' && g.pinch && g.pointers.size === 2) {
    const { a, b } = pinchOf(g.pointers);
    const anchor = xToTime(g.pinch.mid, g.pinch.view, width);
    const span = (g.pinch.view.spanMs * g.pinch.dist) / (Math.abs(a - b) || 1);
    c.queue({ type: 'setView', view: { startMs: anchor - (((a + b) / 2) / width) * span, spanMs: span } });
    return;
  }
  if (g.mode === 'scrub') {
    c.queue({ type: 'setCursor', t: xToTime(Math.min(width, Math.max(0, x)), state.view, width) });
    return;
  }
  if (g.mode === 'pending' && Math.abs(x - g.downX) > TAP_SLOP_PX) c.setMode('tape');
  if (g.mode !== 'tape') return;
  const dt = ((x - g.downX) / width) * g.startView.spanMs;
  const view = clampView({ startMs: g.startView.startMs - dt, spanMs: g.startView.spanMs }, state.bounds);
  c.queue({ type: 'moveTape', t: g.startMs - (g.startView.startMs - view.startMs), view });
}

/** Pointer up: a tap places the cursor; a flick of the tape or the knob coasts with momentum. */
export function onTrackUp(c: PointerContext, e: ReactPointerEvent<HTMLCanvasElement>): void {
  const { g } = c;
  if (!g.pointers.has(e.pointerId)) return;
  g.pointers.delete(e.pointerId);
  const state = c.state();
  const width = c.width();
  const vx = releaseVelocity(g.samples, performance.now());
  if (g.mode === 'pending' && e.type === 'pointerup') c.queue({ type: 'setCursor', t: xToTime(c.localX(e), state.view, width) });
  else if (g.mode === 'tape' && Math.abs(vx) > 80) c.startFling((-vx / width) * state.view.spanMs, true);
  else if (g.mode === 'scrub' && Math.abs(vx) > 120) c.startFling((vx / width) * state.view.spanMs, false);
  else if (g.mode === 'scrub') c.stopLoop();
  if (g.pointers.size === 0) c.setMode('idle');
}

/** Double-click zooms in ×4 around the pointer. */
export function onTrackDoubleClick(c: PointerContext, e: { clientX: number }): void {
  const state = c.state();
  const anchor = xToTime(c.localX(e), state.view, c.width());
  c.queue({ type: 'setView', view: zoomAround(state.view, state.view.spanMs * 0.25, anchor, state.bounds) });
}

/** Wheel: Ctrl/⌘ zooms around the pointer, otherwise pans. */
export function wheelAction(e: WheelEvent, x: number, state: MomentState, width: number): MomentAction {
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? width : 1;
  if (e.ctrlKey || e.metaKey) {
    const anchor = xToTime(x, state.view, width);
    return { type: 'setView', view: zoomAround(state.view, state.view.spanMs * Math.exp(e.deltaY * unit * 0.0025), anchor, state.bounds) };
  }
  const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
  return { type: 'pan', deltaMs: (d / width) * state.view.spanMs };
}
