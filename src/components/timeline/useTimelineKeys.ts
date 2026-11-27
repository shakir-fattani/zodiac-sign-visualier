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

/** Runs the action for a slider key; returns false when the key isn't a timeline key. */
function runKey(e: KeyboardEvent, o: TimelineKeyOptions): boolean {
  const { state, dispatch } = o;
  const steps = e.shiftKey ? 10 : 1;
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      dispatch({ type: 'stepCursor', steps });
      return true;
    case 'ArrowLeft':
    case 'ArrowDown':
      dispatch({ type: 'stepCursor', steps: -steps });
      return true;
    case 'PageUp':
    case 'PageDown': {
      const t = majorTickStep(state, o.width, e.key === 'PageUp' ? 1 : -1);
      if (t !== null) dispatch({ type: 'setCursor', t, snap: false });
      return true;
    }
    case 'Home':
    case 'End':
      dispatch({ type: 'centerOn', t: e.key === 'Home' ? state.bounds.minMs : state.bounds.maxMs });
      return true;
    case '+':
    case '=':
    case '-':
    case '_':
      dispatch({ type: 'zoom', direction: e.key === '+' || e.key === '=' ? 1 : -1 });
      return true;
    case 't':
    case 'T':
      o.onToday();
      return true;
    case ' ':
      o.onTogglePlay();
      return true;
    default:
      return false;
  }
}

/**
 * Slider keys (spec Amendment 1): ←/→ one step (a day, or an hour below day zoom), Shift ×10, PageUp/PageDown a major
 * tick, Home/End birth / +100 y, +/− zoom, T today, Space play/pause.
 */
export function useTimelineKeys(o: TimelineKeyOptions): (e: KeyboardEvent) => void {
  return useCallback(
    (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (!runKey(e, o)) return;
      e.preventDefault();
      o.onInteract();
    },
    [o],
  );
}
