import { useCallback, type Dispatch, type KeyboardEvent } from 'react';
import { computeTicks } from '../../lib/timeScale';
import type { MomentAction, MomentState } from '../../state/momentReducer';

/** Options for {@link useTimelineKeys}. */
export interface TimelineKeyOptions {
  state: MomentState;
  dispatch: Dispatch<MomentAction>;
  width: number;
  onInteract: () => void;
  onToday: () => void;
  onTogglePlay: () => void;
}

/** The next / previous major tick from the cursor (PageUp / PageDown). */
function majorTickStep(state: MomentState, width: number, dir: 1 | -1): number | null {
  const wide = { startMs: state.view.startMs - state.view.spanMs, spanMs: state.view.spanMs * 3 };
  const ticks = computeTicks(wide, width * 3, state.zone).major.map((m) => m.t);
  const next = dir > 0 ? ticks.find((t) => t > state.cursorMs + 1000) : [...ticks].reverse().find((t) => t < state.cursorMs - 1000);
  return next ?? null;
}

/** Keys handled by the timeline slider. */
export const TIMELINE_KEYS: ReadonlySet<string> = new Set(['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', '+', '=', '-', '_', 't', 'T', ' ']);
/** Keys that move the cursor by hand, and therefore pause playback. */
export const CURSOR_KEYS: ReadonlySet<string> = new Set(['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);

/** Runs the action for a slider key (the caller has already checked {@link TIMELINE_KEYS}). */
function runKey(e: TimelineKeyEvent, o: TimelineKeyOptions): void {
  const { state, dispatch } = o;
  const steps = e.shiftKey ? 10 : 1;
  if (CURSOR_KEYS.has(e.key)) dispatch({ type: 'pause' });
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      dispatch({ type: 'stepCursor', steps });
      return;
    case 'ArrowLeft':
    case 'ArrowDown':
      dispatch({ type: 'stepCursor', steps: -steps });
      return;
    case 'PageUp':
    case 'PageDown': {
      const t = majorTickStep(state, o.width, e.key === 'PageUp' ? 1 : -1);
      if (t !== null) dispatch({ type: 'setCursor', t, snap: false });
      return;
    }
    case 'Home':
    case 'End':
      dispatch({ type: 'centerOn', t: e.key === 'Home' ? state.bounds.minMs : state.bounds.maxMs });
      return;
    case '+':
    case '=':
    case '-':
    case '_':
      dispatch({ type: 'zoom', direction: e.key === '+' || e.key === '=' ? 1 : -1 });
      return;
    case 't':
    case 'T':
      o.onToday();
      return;
    case ' ':
      o.onTogglePlay();
      return;
    default:
      return;
  }
}

/** The minimal key-event surface the handler needs (lets tests pass plain objects). */
export type TimelineKeyEvent = Pick<KeyboardEvent, 'key' | 'shiftKey' | 'altKey' | 'ctrlKey' | 'metaKey' | 'preventDefault'>;

/**
 * Handles one slider key. Interaction is signalled BEFORE the key runs: interaction cancels any running tween, so it
 * must not cancel the jump the key itself starts (e.g. T → Today).
 */
export function handleTimelineKey(e: TimelineKeyEvent, o: TimelineKeyOptions): void {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (!TIMELINE_KEYS.has(e.key)) return;
  e.preventDefault();
  o.onInteract();
  runKey(e, o);
}

/**
 * Slider keys (spec Amendment 1): ←/→ one step (a day, or an hour below day zoom), Shift ×10, PageUp/PageDown a major
 * tick, Home/End birth / +100 y, +/− zoom, T today, Space play/pause.
 */
export function useTimelineKeys(o: TimelineKeyOptions): (e: KeyboardEvent) => void {
  return useCallback((e: KeyboardEvent) => handleTimelineKey(e, o), [o]);
}
