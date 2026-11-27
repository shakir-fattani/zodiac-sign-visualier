import { DateTime } from 'luxon';
import { clamp, clampView, keyStepMs, lifetimeBounds, MS, panBy, snapCursor, steppedLevel, zoomAround, ZOOM_LEVELS, type ScaleBounds, type ScaleView } from '../lib/timeScale';

/** Playback speeds: simulated time per real second. */
export const PLAYBACK_SPEEDS = {
  '1min': MS.minute,
  '1h': MS.hour,
  '1d': MS.day,
  '1mo': MS.month,
} as const;

/** A playback speed id. */
export type PlaybackSpeed = keyof typeof PLAYBACK_SPEEDS;

/** Shared "selected moment" state for the time scale, charts and compass. */
export interface MomentState {
  birthMs: number;
  zone: string;
  bounds: ScaleBounds;
  /** The selected moment (ms since epoch). */
  cursorMs: number;
  /** The time scale's visible window. */
  view: ScaleView;
  playing: boolean;
  speed: PlaybackSpeed;
  direction: 1 | -1;
}

/** Actions accepted by {@link momentReducer}. */
export type MomentAction =
  | { type: 'init'; birthMs: number; zone: string; nowMs: number }
  | { type: 'setCursor'; t: number; snap?: boolean }
  /** Jump: place the cursor exactly at `t` and centre the view on it. */
  | { type: 'centerOn'; t: number }
  /** Tape drag: move the view and the cursor together (cursor snapped for the new view). */
  | { type: 'moveTape'; t: number; view: ScaleView }
  | { type: 'stepCursor'; steps: number }
  | { type: 'setView'; view: ScaleView }
  | { type: 'pan'; deltaMs: number }
  | { type: 'zoom'; direction: 1 | -1; anchorMs?: number }
  | { type: 'zoomTo'; spanMs: number; anchorMs?: number }
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'setSpeed'; speed: PlaybackSpeed }
  | { type: 'reverse' }
  | { type: 'tick'; elapsedMs: number };

/** Default zoom when a chart is first loaded: one year around the cursor. */
const INITIAL_SPAN = MS.year;

/** Pans the view (minimally) so `t` stays visible, keeping a 5% margin. */
export function ensureVisible(view: ScaleView, t: number, bounds: ScaleBounds): ScaleView {
  const clamped = clampView(view, bounds);
  const margin = clamped.spanMs * 0.05;
  let next = clamped;
  if (t < clamped.startMs + margin) next = clampView({ ...clamped, startMs: t - margin }, bounds);
  else if (t > clamped.startMs + clamped.spanMs - margin) next = clampView({ ...clamped, startMs: t + margin - clamped.spanMs }, bounds);
  // Keep the same object when nothing moved, so memoised consumers (e.g. lanes) do not recompute every tick.
  return next.startMs === view.startMs && next.spanMs === view.spanMs ? view : next;
}

/** Initial state for a birth: cursor at now (clamped to the lifetime), one-year view centred on it. */
export function initialMomentState(birthMs: number, zone: string, nowMs: number): MomentState {
  const bounds = lifetimeBounds(birthMs, zone);
  const cursorMs = clamp(nowMs, bounds.minMs, bounds.maxMs);
  const view = clampView({ startMs: cursorMs - INITIAL_SPAN / 2, spanMs: INITIAL_SPAN }, bounds);
  return { birthMs, zone, bounds, cursorMs, view, playing: false, speed: '1d', direction: 1 };
}

function withCursor(state: MomentState, t: number): MomentState {
  const cursorMs = clamp(t, state.bounds.minMs, state.bounds.maxMs);
  return { ...state, cursorMs, view: ensureVisible(state.view, cursorMs, state.bounds) };
}

function advance(state: MomentState, elapsedMs: number): MomentState {
  if (!state.playing || !Number.isFinite(elapsedMs) || elapsedMs <= 0) return state;
  const next = state.cursorMs + state.direction * PLAYBACK_SPEEDS[state.speed] * (elapsedMs / 1000);
  const hitEdge = next <= state.bounds.minMs || next >= state.bounds.maxMs;
  return { ...withCursor(state, next), playing: !hitEdge };
}

/** The cursor moved by `steps` key steps: calendar days in the birth zone (DST-safe), or hours below day zoom. */
export function steppedCursor(state: MomentState, steps: number): number {
  const step = keyStepMs(state.view);
  if (step !== MS.day) return state.cursorMs + steps * step;
  return DateTime.fromMillis(state.cursorMs, { zone: state.zone }).plus({ days: steps }).toMillis();
}

/** Pure reducer for the shared moment state. */
export function momentReducer(state: MomentState, action: MomentAction): MomentState {
  switch (action.type) {
    case 'init':
      return initialMomentState(action.birthMs, action.zone, action.nowMs);
    case 'setCursor':
      return withCursor(state, action.snap === false ? action.t : snapCursor(action.t, state.view, state.birthMs, state.zone));
    case 'centerOn': {
      const cursorMs = clamp(action.t, state.bounds.minMs, state.bounds.maxMs);
      return { ...state, cursorMs, view: clampView({ startMs: cursorMs - state.view.spanMs / 2, spanMs: state.view.spanMs }, state.bounds) };
    }
    case 'moveTape': {
      const view = clampView(action.view, state.bounds);
      const snapped = clamp(snapCursor(action.t, view, state.birthMs, state.zone), state.bounds.minMs, state.bounds.maxMs);
      return { ...state, view: ensureVisible(view, snapped, state.bounds), cursorMs: snapped };
    }
    case 'stepCursor':
      return withCursor(state, steppedCursor(state, action.steps));
    case 'setView':
      return { ...state, view: clampView(action.view, state.bounds) };
    case 'pan':
      return { ...state, view: panBy(state.view, action.deltaMs, state.bounds) };
    case 'zoom':
      return { ...state, view: zoomAround(state.view, steppedLevel(state.view.spanMs, action.direction).spanMs, action.anchorMs ?? state.cursorMs, state.bounds) };
    case 'zoomTo':
      return { ...state, view: zoomAround(state.view, action.spanMs, action.anchorMs ?? state.cursorMs, state.bounds) };
    case 'play': {
      const atEnd = state.direction === 1 ? state.cursorMs >= state.bounds.maxMs : state.cursorMs <= state.bounds.minMs;
      return atEnd ? state : { ...state, playing: true };
    }
    case 'pause':
      return { ...state, playing: false };
    case 'setSpeed':
      return { ...state, speed: action.speed };
    case 'reverse':
      return { ...state, direction: state.direction === 1 ? -1 : 1 };
    case 'tick':
      return advance(state, action.elapsedMs);
    default:
      return state;
  }
}

/** Zoom level ids, re-exported for UI menus. */
export const ZOOM_LEVEL_IDS = ZOOM_LEVELS.map((z) => z.id);
