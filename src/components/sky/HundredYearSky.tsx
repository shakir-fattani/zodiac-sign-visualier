import { useEffect, useMemo, useState } from 'react';
import type { NatalChart } from '../../astro/chart';
import { useCompassHeading } from '../../hooks/useCompassHeading';
import { useDragRotate } from '../../hooks/useDragRotate';
import { useMomentTween } from '../../hooks/useMomentTween';
import { usePlayback } from '../../hooks/usePlayback';
import { useMoment } from '../../state/MomentProvider';
import { AffectCard } from '../insight/AffectCard';
import { SignatureCards } from '../insight/SignatureCards';
import { TimelineColumn } from '../timeline/TimelineColumn';
import { CoachHint } from './CoachHint';
import { CompassPermissionDialog } from './CompassPermissionDialog';
import { SkyStage } from './SkyStage';
import { rotateWithCompass, useMomentControls, useRotateKeys, useStageControls } from './useHundredYearControls';
import { useLifeMilestones } from './useLifeMilestones';
import { useSkyFrame } from './useSkyFrame';
import { INFLUENCE_RULES, useNatalSkyData, useSkyModel } from './useSkyModel';
import '../../styles/hundred-year.css';
import '../../styles/hundred-year-timeline.css';

/** Props for {@link HundredYearSky}. */
export interface HundredYearSkyProps {
  natal: NatalChart;
}

const NOW_REFRESH_MS = 60_000;

/** "Now", refreshed every minute so "you are here" keeps up with the clock. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), NOW_REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** Closes the permission dialog and starts the (real or simulated) phone compass. */
function allowCompass(setDialog: (open: boolean) => void, start: () => void): void {
  setDialog(false);
  start();
}

/** The Hundred-Year Sky hero: compass + astrolabe on the left, lifetime timeline and insight on the right. */
export function HundredYearSky({ natal }: HundredYearSkyProps) {
  const { state, dispatch } = useMoment();
  usePlayback(state.playing, dispatch);
  const nowMs = useNow();
  const controls = useMomentControls(state, dispatch, useMomentTween(state.cursorMs, dispatch));
  const natalData = useNatalSkyData(natal);
  const stage = useStageControls(natalData.signs, controls);
  const rotate = useDragRotate(0);
  const heading = useCompassHeading(rotate.rotationDeg);
  useRotateKeys(rotate.nudge);
  const place = useMemo(() => ({ latitude: natal.input.latitude, longitude: natal.input.longitude }), [natal.input.latitude, natal.input.longitude]);
  const frame = useSkyFrame(state.cursorMs, state.playing, place, stage.ui.zodiac, natal.vedic.nodeType);
  const model = useSkyModel(frame, stage.ui.zodiac, stage.pick, stage.method, natalData);
  const life = useLifeMilestones(natal, stage.ui.zodiac, state.bounds, model.focusIdx, state.cursorMs);
  const affect = (
    <AffectCard influence={model.influence} system={model.system} rules={INFLUENCE_RULES} role={model.role} zodiac={stage.ui.zodiac} zone={state.zone} nextJupiter={life.nextJupiter} nextSaturn={life.nextSaturn} note={model.notes[0]} onSystem={stage.setMethod} onJump={controls.onJump} />
  );
  return (
    <div className="hy">
      <CoachHint done={controls.interacted} onDismiss={controls.dismissHint} />
      <div className="hy-grid">
        <SkyStage natal={natal} natalData={natalData} frame={frame} model={model} cursorMs={state.cursorMs} nowMs={nowMs} rotate={rotateWithCompass(rotate, heading)} heading={heading} onCompassButton={() => (heading.mode === 'off' ? stage.setDialog(true) : heading.stop())} {...stage} />
        <TimelineColumn
          natal={natal}
          state={state}
          dispatch={dispatch}
          nowMs={nowMs}
          zodiac={stage.ui.zodiac}
          focusIdx={model.focusIdx}
          natalSigns={natalData.natalSigns[stage.ui.zodiac]}
          life={life}
          controls={controls}
          after={<SignatureCards natal={natal} onPick={stage.onSignature} onHover={stage.onHighlight} />}
        >
          {affect}
        </TimelineColumn>
      </div>
      <CompassPermissionDialog open={stage.dialog} onCancel={() => stage.setDialog(false)} onAllow={() => allowCompass(stage.setDialog, heading.start)} />
      <p className="sr-only" aria-live="polite">
        {controls.announce}
      </p>
    </div>
  );
}
