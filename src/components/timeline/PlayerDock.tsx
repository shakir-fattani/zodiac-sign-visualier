import type { Dispatch } from 'react';
import { t } from '../../i18n/strings';
import type { MomentAction, MomentState } from '../../state/momentReducer';
import { LifeBar } from './LifeBar';
import { Transport } from './Transport';

/** Props for {@link PlayerDock}. */
export interface PlayerDockProps {
  state: MomentState;
  dispatch: Dispatch<MomentAction>;
  nowMs: number;
  pins: readonly { ms: number; glyph: string }[];
  whenLine: string;
  onPlay: (direction: 1 | -1) => void;
  onInteract: () => void;
}

/** The big Play button and the 100-year life bar (pinned to the bottom on phones), with the transport row below. */
export function PlayerDock({ state, dispatch, nowMs, pins, whenLine, onPlay, onInteract }: PlayerDockProps) {
  const forward = state.playing && state.direction === 1;
  return (
    <div className="player">
      <div className="dock">
        <button type="button" className="play-big" aria-pressed={forward} aria-label={forward ? t('pauseAria') : t('playForwardAria')} onClick={() => onPlay(1)}>
          <span className="play-big-icon" aria-hidden="true">
            {forward ? '❚❚' : '▶'}
          </span>
          <span className="play-big-label">{forward ? t('pause') : t('play')}</span>
        </button>
        <div className="dock-main">
          <p className="dock-when">{whenLine}</p>
          <LifeBar state={state} dispatch={dispatch} nowMs={nowMs} pins={pins} ageZeroLabel={t('ageZero')} onInteract={onInteract} />
        </div>
      </div>
      <Transport state={state} dispatch={dispatch} onPlay={onPlay} onInteract={onInteract} />
    </div>
  );
}
