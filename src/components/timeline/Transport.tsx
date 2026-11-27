import type { Dispatch } from 'react';
import { t } from '../../i18n/strings';
import { keyStepMs, MS } from '../../lib/timeScale';
import { PLAYBACK_SPEEDS, type MomentAction, type MomentState, type PlaybackSpeed } from '../../state/momentReducer';
import { RadioPills } from '../ui/RadioPills';

/** Props for {@link Transport}. */
export interface TransportProps {
  state: MomentState;
  dispatch: Dispatch<MomentAction>;
  onPlay: (direction: 1 | -1) => void;
  onInteract: () => void;
}

const SPEED_LABEL = { '1min': 'skySpeed1min', '1h': 'skySpeed1h', '1d': 'skySpeed1d', '1mo': 'skySpeed1mo' } as const;
const SPEED_LONG = { '1min': 'speedLong1min', '1h': 'speedLong1h', '1d': 'speedLong1d', '1mo': 'speedLong1mo' } as const;
const SPEEDS = Object.keys(PLAYBACK_SPEEDS) as PlaybackSpeed[];

/** Step back / play backward / step forward, and the speed pills. */
export function Transport({ state, dispatch, onPlay, onInteract }: TransportProps) {
  const hourly = keyStepMs(state.view) === MS.hour;
  const back = state.playing && state.direction === -1;
  const step = (steps: number): void => {
    onInteract();
    dispatch({ type: 'pause' });
    dispatch({ type: 'stepCursor', steps });
  };
  return (
    <div className="transport" role="group" aria-label={t('playbackLabel')}>
      <button type="button" className="tbtn" aria-label={t(hourly ? 'stepBackHour' : 'stepBackDay')} onClick={() => step(-1)}>
        <span aria-hidden="true">‹</span>
      </button>
      <button type="button" className="tbtn" aria-pressed={back} aria-label={back ? t('pauseAria') : t('playBackAria')} onClick={() => onPlay(-1)}>
        <span aria-hidden="true">{back ? '❚❚' : '◀'}</span>
      </button>
      <button type="button" className="tbtn" aria-label={t(hourly ? 'stepFwdHour' : 'stepFwdDay')} onClick={() => step(1)}>
        <span aria-hidden="true">›</span>
      </button>
      <span className="speed-group">
        <span className="transport-k" id="speed-label">
          {t('speedLabel')}
        </span>
        <RadioPills
          label={t('speedLabel')}
          value={state.speed}
          onChange={(speed) => dispatch({ type: 'setSpeed', speed })}
          options={SPEEDS.map((s) => ({ value: s, label: t(SPEED_LABEL[s]), ariaLabel: t(SPEED_LONG[s]) }))}
        />
      </span>
    </div>
  );
}
