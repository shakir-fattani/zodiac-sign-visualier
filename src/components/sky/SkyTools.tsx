import { useId } from 'react';
import type { CompassMode } from '../../hooks/useCompassHeading';
import { t } from '../../i18n/strings';
import { DIR8_SHORT, dir8, norm360 } from '../../lib/skyWords';
import type { SkyView } from './types';

/** Props for {@link SkyTools}. */
export interface SkyToolsProps {
  view: SkyView;
  showBelow: boolean;
  onShowBelow: (v: boolean) => void;
  facingDeg: number;
  onRotate: (deltaDeg: number) => void;
  onReset: () => void;
  compassMode: CompassMode;
  onCompass: () => void;
}

const COMPASS_LABEL: Readonly<Record<CompassMode, 'phoneCompass' | 'compassRequesting' | 'compassOnReal' | 'compassOnSim'>> = {
  off: 'phoneCompass',
  requesting: 'compassRequesting',
  real: 'compassOnReal',
  sim: 'compassOnSim',
};

/** Below-horizon switch, ⟲ / facing / ⟳ rotation, and the phone-compass button. */
export function SkyTools({ view, showBelow, onShowBelow, facingDeg, onRotate, onReset, compassMode, onCompass }: SkyToolsProps) {
  const id = useId();
  const facing = norm360(facingDeg);
  return (
    <div className="stage-tools">
      {view === 'sky' ? (
        <label className="switch" htmlFor={id}>
          <input id={id} type="checkbox" checked={showBelow} onChange={(e) => onShowBelow(e.target.checked)} />
          <span className="switch-track" aria-hidden="true" />
          <span>{t('skyShowBelow')}</span>
        </label>
      ) : null}
      <div className="rotate-tools" role="group" aria-label={t('resetRotation')}>
        <button type="button" className="icon-btn" aria-label={t('skyRotateLeft')} onClick={() => onRotate(-15)}>
          ⟲
        </button>
        <button type="button" className="chip-btn" aria-label={`${t('facing', { dir: DIR8_SHORT[dir8(facing)], deg: Math.round(facing) })}. ${t('resetRotation')}`} onClick={onReset}>
          <span className="facing-needle" aria-hidden="true" />
          {t('facing', { dir: DIR8_SHORT[dir8(facing)], deg: Math.round(facing) })}
        </button>
        <button type="button" className="icon-btn" aria-label={t('skyRotateRight')} onClick={() => onRotate(15)}>
          ⟳
        </button>
      </div>
      <button type="button" className="chip-btn chip-btn--accent" aria-pressed={compassMode !== 'off'} onClick={onCompass}>
        <span aria-hidden="true">◎</span> {t(COMPASS_LABEL[compassMode])}
      </button>
    </div>
  );
}
