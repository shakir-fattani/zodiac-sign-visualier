import { useRef, type Dispatch, type ReactNode } from 'react';
import type { NatalChart } from '../../astro/chart';
import { useElementWidth } from '../../hooks/useElementWidth';
import { LANE_BODIES, useLaneCache } from '../../hooks/useLaneCache';
import { t } from '../../i18n/strings';
import type { MomentAction, MomentState } from '../../state/momentReducer';
import type { MomentControls } from '../sky/useHundredYearControls';
import type { LifeMilestones } from '../sky/useLifeMilestones';
import { JumpChips } from './JumpChips';
import { LaneTrack } from './LaneTrack';
import { MilestoneChips } from './MilestoneChips';
import { MomentReadout } from './MomentReadout';
import { PlayerDock } from './PlayerDock';
import { useTimelineKeys } from './useTimelineKeys';
import { useTimelineView } from './useTimelineView';
import { ZoomPills } from './ZoomPills';

/** Props for {@link TimelineColumn}. */
export interface TimelineColumnProps {
  natal: NatalChart;
  state: MomentState;
  dispatch: Dispatch<MomentAction>;
  nowMs: number;
  zodiac: 'tropical' | 'sidereal';
  focusIdx: number;
  natalSigns: Readonly<Record<string, number>>;
  life: LifeMilestones;
  controls: MomentControls;
  /** Insight card shown right below the timeline. */
  children: ReactNode;
  /** Content after the milestones (the sky signature). */
  after: ReactNode;
}

/** The right column: readout, Play + life bar, jumps, zoom, lanes, then the insight card, milestones and signature. */
export function TimelineColumn(p: TimelineColumnProps) {
  const { state, controls } = p;
  const hostRef = useRef<HTMLDivElement | null>(null);
  const width = useElementWidth(hostRef, 600);
  const lanes = useLaneCache(state.view, width, state.bounds, p.zodiac, p.natal.vedic.nodeType);
  const view = useTimelineView(state, p.nowMs, p.life.milestones);
  const onKeyDown = useTimelineKeys({ state, dispatch: p.dispatch, width, onInteract: controls.onInteract, onToday: () => controls.onJump(p.nowMs, t('jumpToday')), onTogglePlay: () => controls.onPlay(state.direction) });
  const hidden = LANE_BODIES.filter((b) => !lanes.resolvable(b)).map((b) => t(`planet${b}`));
  return (
    <section className="timeline" aria-labelledby="tl-title">
      <h2 className="sr-only" id="tl-title">
        {t('tlTitle')}
      </h2>
      <MomentReadout ms={state.cursorMs} nowMs={p.nowMs} zone={state.zone} age={view.age} caption={view.caption} milestoneLabel={(id) => p.life.milestones.find((m) => m.id === id)?.label ?? ''} />
      <PlayerDock state={state} dispatch={p.dispatch} nowMs={p.nowMs} pins={view.pins} whenLine={view.whenLine} onPlay={controls.onPlay} onInteract={controls.onInteract} />
      <JumpChips targets={view.targets} nowMs={p.nowMs} zone={state.zone} bounds={state.bounds} cursorMs={state.cursorMs} focusIdx={p.focusIdx} nextJupiter={p.life.nextJupiter} onJump={controls.onJump} />
      <ZoomPills state={state} dispatch={p.dispatch} onInteract={controls.onInteract} />
      <LaneTrack state={state} dispatch={p.dispatch} width={width} lanes={lanes} natalSigns={p.natalSigns} focusIdx={p.focusIdx} nowMs={p.nowMs} pins={view.pins} knobLabel={view.knobLabel} valueText={view.valueText} interacted={controls.interacted} onInteract={controls.onInteract} onKeyDown={onKeyDown} canvasHostRef={hostRef} />
      <p className="lanes-note">{hidden.length === 0 ? t('lanesNote') : t(hidden.length === 1 ? 'lanesNoteHiddenOne' : 'lanesNoteHidden', { names: hidden.join(', ') })}</p>
      <p className="tl-keys">{t('keysHint')}</p>
      {p.children}
      <MilestoneChips milestones={p.life.milestones} searching={p.life.searching} zone={state.zone} onJump={controls.onJump} />
      {p.after}
    </section>
  );
}
