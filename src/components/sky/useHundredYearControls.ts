import { useCallback, useEffect, useState, type Dispatch, type PointerEvent } from 'react';
import { signNameOf } from '../../astro/angles';
import type { InfluenceSystem } from '../../astro/influence';
import type { ZodiacSystem } from '../../astro/sky';
import type { CompassHeading } from '../../hooks/useCompassHeading';
import type { DragRotateResult } from '../../hooks/useDragRotate';
import { zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import { NO_FOCUS_PICK, withFocusPick, type FocusPick, type PersonalSignsByZodiac } from '../../lib/focusSign';
import type { MomentAction, MomentState } from '../../state/momentReducer';
import type { StageState } from './SkyStage';
import type { SkySelection, SkyView } from './types';

/** Time actions shared by the timeline and the insight cards. */
export interface MomentControls {
  interacted: boolean;
  announce: string;
  setAnnounce: (s: string) => void;
  dismissHint: () => void;
  onInteract: () => void;
  /** Interact and pause playback: for drags and scrubs that move the cursor by hand. */
  onScrub: () => void;
  onJump: (ms: number, label: string) => void;
  onPlay: (direction: 1 | -1) => void;
}

/** Jumps (eased), play / pause / reverse, and the first-interaction flag that hides the hint. */
export function useMomentControls(state: MomentState, dispatch: Dispatch<MomentAction>, tween: { tweenTo: (ms: number) => void; cancel: () => void }): MomentControls {
  const [interacted, setInteracted] = useState(false);
  const [announce, setAnnounce] = useState('');
  const onInteract = useCallback(() => {
    setInteracted(true);
    tween.cancel();
  }, [tween]);
  const onScrub = useCallback(() => {
    onInteract();
    dispatch({ type: 'pause' });
  }, [onInteract, dispatch]);
  const onJump = useCallback(
    (ms: number, label: string) => {
      onInteract();
      dispatch({ type: 'pause' });
      tween.tweenTo(ms);
      setAnnounce(t('jumped', { label, date: zonedDateTime(ms, state.zone).longDate }));
    },
    [onInteract, dispatch, tween, state.zone],
  );
  const onPlay = useCallback(
    (direction: 1 | -1) => {
      onInteract();
      if (state.playing && state.direction === direction) {
        dispatch({ type: 'pause' });
        return;
      }
      if (state.direction !== direction) dispatch({ type: 'reverse' });
      dispatch({ type: 'play' });
    },
    [onInteract, dispatch, state.playing, state.direction],
  );
  return { interacted, announce, setAnnounce, dismissHint: () => setInteracted(true), onInteract, onScrub, onJump, onPlay };
}

/** Compass-column UI state: view, zodiac, below-horizon, focus pick, aspect method, selection, highlight, dialog. */
export interface StageControls {
  ui: StageState;
  pick: FocusPick;
  method: InfluenceSystem | null;
  dialog: boolean;
  setDialog: (open: boolean) => void;
  setMethod: (m: InfluenceSystem | null) => void;
  onView: (v: SkyView) => void;
  onZodiac: (z: ZodiacSystem) => void;
  onShowBelow: (v: boolean) => void;
  onPick: (signIndex: number) => void;
  onSelect: (sel: SkySelection | null) => void;
  onHighlight: (ids: readonly string[] | null) => void;
  onSignature: (sel: SkySelection, zodiac: ZodiacSystem) => void;
}

/** State and handlers for the compass column (immutable updates). */
export function useStageControls(signs: PersonalSignsByZodiac, controls: MomentControls): StageControls {
  const [ui, setUi] = useState<StageState>({ view: 'sky', zodiac: 'sidereal', showBelow: true, selected: null, highlight: [] });
  const [pick, setPick] = useState<FocusPick>(NO_FOCUS_PICK);
  const [method, setMethod] = useState<InfluenceSystem | null>(null);
  const [dialog, setDialog] = useState(false);
  return {
    ui,
    pick,
    method,
    dialog,
    setDialog,
    setMethod,
    onView: (view) => setUi((u) => ({ ...u, view, selected: null })),
    onZodiac: (zodiac) => {
      setUi((u) => ({ ...u, zodiac }));
      setMethod(null);
    },
    onShowBelow: (showBelow) => setUi((u) => ({ ...u, showBelow })),
    onPick: (i) => {
      controls.onInteract();
      setPick((p) => withFocusPick(p, signs, ui.zodiac, i));
      controls.setAnnounce(t('focusChanged', { sign: signNameOf(i) }));
    },
    onSelect: (selected) => setUi((u) => ({ ...u, selected })),
    onHighlight: (ids) => setUi((u) => ({ ...u, highlight: ids ?? [] })),
    onSignature: (selected, zodiac) => {
      controls.onInteract();
      setUi((u) => ({ ...u, selected, zodiac }));
      setMethod(null);
    },
  };
}

/** Drag-to-rotate bindings that leave taps on objects alone and switch the phone compass off when dragging. */
export function rotateWithCompass(rotate: DragRotateResult, heading: CompassHeading): DragRotateResult {
  return {
    ...rotate,
    bind: {
      ...rotate.bind,
      onPointerDown: (e: PointerEvent) => {
        // A press on a planet or star is a tap (opens its card), not the start of a rotation drag.
        if (e.target instanceof Element && e.target.closest('.obj')) return;
        if (heading.mode !== 'off') heading.stop();
        rotate.bind.onPointerDown(e);
      },
    },
  };
}

/** `[` and `]` rotate the dial by hand (Shift for 1°), never changing the time. */
export function useRotateKeys(nudge: (deg: number) => void): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const target = e.target;
      if (target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (e.key !== '[' && e.key !== ']') return;
      e.preventDefault();
      nudge((e.key === '[' ? -1 : 1) * (e.shiftKey ? 1 : 15));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nudge]);
}
