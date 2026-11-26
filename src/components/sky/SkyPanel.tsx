import { useEffect, useMemo, useState, type Dispatch } from 'react';
import type { NatalChart } from '../../astro/chart';
import { usePlayback } from '../../hooks/usePlayback';
import { useDragRotate } from '../../hooks/useDragRotate';
import { useDeviceHeading } from '../../hooks/useDeviceHeading';
import { useMoment } from '../../state/MomentProvider';
import type { MomentAction, PlaybackSpeed } from '../../state/momentReducer';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Button } from '../ui/Button';
import { t } from '../../i18n/strings';
import { SkyCompass } from './SkyCompass';
import { AstrolabeDial } from './AstrolabeDial';
import { useSkyFrame } from './useSkyFrame';
import { formatSkyMomentReadout } from './formatSkyMoment';

type SkyView = 'compass' | 'astrolabe';
type ZodiacMode = 'tropical' | 'sidereal';

export interface SkyPanelProps {
  natal: NatalChart;
}

const SPEED_OPTIONS: { value: PlaybackSpeed; label: string }[] = [
  { value: '1min', label: t('skySpeed1min') },
  { value: '1h', label: t('skySpeed1h') },
  { value: '1d', label: t('skySpeed1d') },
  { value: '1mo', label: t('skySpeed1mo') },
];

export function SkyPanel({ natal }: SkyPanelProps) {
  const { state, dispatch } = useMoment();
  usePlayback(state.playing, dispatch);

  const [view, setView] = useState<SkyView>('compass');
  const [zodiac, setZodiac] = useState<ZodiacMode>('tropical');
  const [showBelow, setShowBelow] = useState(true);
  const drag = useDragRotate(0);
  const device = useDeviceHeading();

  const place = useMemo(
    () => ({ latitude: natal.input.latitude, longitude: natal.input.longitude }),
    [natal.input.latitude, natal.input.longitude],
  );

  const frame = useSkyFrame(state.cursorMs, state.playing, place, zodiac, natal.vedic.nodeType);
  const heading = device.status === 'active' ? device.headingDeg : null;
  const effectiveRotation = drag.rotationDeg - (heading ?? 0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const target = e.target;
      if (target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const step = e.shiftKey ? 1 : 15;
      if (e.key === '[') {
        e.preventDefault();
        drag.nudge(-step);
      }
      if (e.key === ']') {
        e.preventDefault();
        drag.nudge(step);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drag]);

  const readout = formatSkyMomentReadout(natal.time.utc, new Date(state.cursorMs), state.zone);

  return (
    <section className="space-y-4 overflow-x-hidden" aria-labelledby="sky-panel-heading">
      <h2 id="sky-panel-heading" className="font-[family-name:var(--font-display)] text-[length:var(--text-lg)]">
        {t('skyPanelTitle')}
      </h2>
      <SegmentedControl
        name="sky-view"
        legend={t('skyViewLegend')}
        value={view}
        options={[
          { value: 'compass', label: t('skyViewCompass') },
          { value: 'astrolabe', label: t('skyViewAstrolabe') },
        ]}
        onChange={setView}
      />
      <MotionControls playing={state.playing} speed={state.speed} dispatch={dispatch} readout={readout} />
      <SegmentedControl
        name="sky-zodiac"
        legend={t('skyZodiacLegend')}
        value={zodiac}
        options={[
          { value: 'tropical', label: t('skyZodiacTropical') },
          { value: 'sidereal', label: t('skyZodiacSidereal') },
        ]}
        onChange={setZodiac}
      />
      <div className="flex flex-wrap gap-3">
        <Toggle label={t('skyShowBelow')} checked={showBelow} onChange={() => setShowBelow((v) => !v)} />
        <Button variant="secondary" onClick={() => (device.status === 'active' ? device.disable() : device.enable())} className="text-xs">
          {t('skyPhoneCompass')}
        </Button>
      </div>
      {device.status === 'denied' ? <p className="text-sm text-[var(--danger)]">{t('skyCompassDenied')}</p> : null}
      {device.status === 'unsupported' ? <p className="text-sm text-[var(--text-muted)]">{t('skyCompassUnsupported')}</p> : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" title={t('skyRotateLeft')} onClick={() => drag.nudge(-15)}>
          <span aria-hidden="true">⟲ </span>
          {t('skyRotateLeftShort')}
        </Button>
        <Button variant="ghost" title={t('skyRotateRight')} onClick={() => drag.nudge(15)}>
          {t('skyRotateRightShort')}
          <span aria-hidden="true"> ⟳</span>
        </Button>
        <Button variant="secondary" onClick={() => drag.reset()}>
          {view === 'compass' ? t('skyRotateReset') : t('skyRotateResetDial')}
        </Button>
      </div>
      {view === 'compass' ? (
        <SkyCompass
          frame={frame}
          rotationDeg={effectiveRotation}
          showBelowHorizon={showBelow}
          zodiac={zodiac}
          bindRotate={drag.bind}
        />
      ) : (
        <AstrolabeDial
          frame={frame}
          zodiac={zodiac}
          animateRete={!state.playing}
          rotationDeg={effectiveRotation}
          bindRotate={drag.bind}
        />
      )}
    </section>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={onChange} className="accent-[var(--accent)]" />
      {label}
    </label>
  );
}

function MotionControls({
  playing,
  speed,
  dispatch,
  readout,
}: {
  playing: boolean;
  speed: PlaybackSpeed;
  dispatch: Dispatch<MomentAction>;
  readout: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" onClick={() => dispatch({ type: playing ? 'pause' : 'play' })}>
        {playing ? t('skyPause') : t('skyPlay')}
      </Button>
      <div className="flex flex-wrap gap-1">
        {SPEED_OPTIONS.map((opt) => (
          <Button
            key={opt.value}
            variant={speed === opt.value ? 'primary' : 'ghost'}
            className="px-2 py-1 text-xs"
            onClick={() => dispatch({ type: 'setSpeed', speed: opt.value })}
          >
            {opt.label}
          </Button>
        ))}
      </div>
      <Button variant="ghost" onClick={() => dispatch({ type: 'reverse' })}>
        {t('skyReverse')}
      </Button>
      <Button variant="secondary" onClick={() => dispatch({ type: 'setCursor', t: Date.now(), snap: false })}>
        {t('skyNow')}
      </Button>
      <p className="w-full text-sm text-[var(--text-muted)] tabular-nums sm:w-auto">{readout}</p>
    </div>
  );
}