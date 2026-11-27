import { useRef, type Dispatch, type KeyboardEvent, type RefObject } from 'react';
import { useCanvasColors } from '../../hooks/useCanvasColors';
import { LANE_BODIES, type LaneCache } from '../../hooks/useLaneCache';
import { t } from '../../i18n/strings';
import type { MomentAction, MomentState } from '../../state/momentReducer';
import { LANE_TOP_GAP, TICK_H } from './drawLanes';
import { laneGlyph, laneMetrics, useLaneTip, useLaneTrackCanvas } from './useLaneTrackCanvas';
import { useTrackGestures } from './useTrackGestures';

/** Props for {@link LaneTrack}. */
export interface LaneTrackProps {
  state: MomentState;
  dispatch: Dispatch<MomentAction>;
  width: number;
  lanes: LaneCache;
  natalSigns: Readonly<Record<string, number>>;
  focusIdx: number;
  nowMs: number;
  pins: readonly { ms: number; glyph: string }[];
  knobLabel: string;
  valueText: string;
  interacted: boolean;
  onInteract: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
  canvasHostRef: RefObject<HTMLDivElement | null>;
}

/** Lane labels: glyph + name (glyph only on phones); dimmed when the lane is too fast to draw. */
function LaneLabels({ lanes, width }: { lanes: LaneCache; width: number }) {
  const { laneH, laneGap } = laneMetrics(width);
  return (
    <div className="lane-labels" aria-hidden="true" style={{ paddingTop: TICK_H + LANE_TOP_GAP, gap: laneGap }}>
      {LANE_BODIES.map((body) => (
        <div key={body} className={`lane-label${lanes.resolvable(body) ? '' : ' is-hidden'}`} style={{ height: laneH }}>
          <span className="lane-label-glyph glyph">{laneGlyph(body)}</span>
          <span className="lane-label-name">{t(`planet${body}`)}</span>
        </div>
      ))}
    </div>
  );
}

/** The calendar track with the gold knob and the planet lanes; `role="slider"` with date + age value text. */
export function LaneTrack(p: LaneTrackProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const colors = useCanvasColors(p.canvasHostRef);
  const gestures = useTrackGestures(canvasRef, { state: p.state, dispatch: p.dispatch, width: p.width, onInteract: p.onInteract });
  useLaneTrackCanvas(canvasRef, { ...p, colors, dragging: gestures.dragging });
  const hover = useLaneTip(p);
  const knobX = ((p.state.cursorMs - p.state.view.startMs) / p.state.view.spanMs) * p.width;
  const mode = gestures.mode;
  return (
    <div className="track-wrap">
      <LaneLabels lanes={p.lanes} width={p.width} />
      <div
        ref={p.canvasHostRef}
        id="timeline-track"
        className={`track${mode === 'tape' ? ' is-panning' : ''}${mode === 'scrub' ? ' is-scrubbing' : ''}`}
        tabIndex={0}
        role="slider"
        aria-label={t('sliderLabel')}
        aria-valuemin={p.state.bounds.minMs}
        aria-valuemax={p.state.bounds.maxMs}
        aria-valuenow={Math.round(p.state.cursorMs)}
        aria-valuetext={p.valueText}
        onKeyDown={p.onKeyDown}
      >
        <canvas ref={canvasRef} style={{ height: laneMetrics(p.width).height }} {...gestures.bind} onPointerMove={(e) => (mode === 'idle' ? hover.onHover(e) : gestures.bind.onPointerMove(e))} onPointerLeave={hover.clear} />
        {!p.interacted && knobX >= 0 && knobX <= p.width ? (
          <div className="nudge" aria-hidden="true" style={{ transform: `translateX(${Math.round(Math.min(Math.max(0, knobX - 14), Math.max(0, p.width - 200)))}px)` }}>
            {t('nudge')}
          </div>
        ) : null}
        {hover.tip ? (
          <div className="lane-tip" style={{ transform: `translate(${Math.round(Math.min(Math.max(0, hover.tip.x - 120), Math.max(0, p.width - 240)))}px, ${Math.round(hover.tip.y)}px)` }}>
            {hover.tip.text}
          </div>
        ) : null}
      </div>
    </div>
  );
}
