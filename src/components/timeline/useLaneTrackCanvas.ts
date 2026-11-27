import { useEffect, useMemo, useState, type PointerEvent, type RefObject } from 'react';
import { signNameOf } from '../../astro/angles';
import type { LaneBody } from '../../astro/moment';
import type { CanvasColors } from '../../hooks/useCanvasColors';
import { LANE_BODIES, type LaneCache } from '../../hooks/useLaneCache';
import { zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import { nodeGlyph, planetGlyph } from '../../lib/planetGlyphs';
import { computeTicks, xToTime } from '../../lib/timeScale';
import type { MomentState } from '../../state/momentReducer';
import { LANE_TOP_GAP, TICK_H, laneY } from './drawLanes';
import { drawTrack, makeHatch } from './drawTrack';

/** Glyph of a lane body. */
export const laneGlyph = (b: LaneBody): string => (b === 'Rahu' || b === 'Ketu' ? nodeGlyph(b) : planetGlyph(b));

/** Lane sizes for a track width. */
export function laneMetrics(width: number): { laneH: number; laneGap: number; height: number; narrow: boolean } {
  const narrow = width < 420;
  const laneH = narrow ? 12 : 13;
  const laneGap = narrow ? 3 : 4;
  return { laneH, laneGap, narrow, height: TICK_H + LANE_TOP_GAP + LANE_BODIES.length * (laneH + laneGap) + 4 };
}

/** What the track canvas draws. */
export interface TrackCanvasInput {
  state: MomentState;
  width: number;
  colors: CanvasColors;
  lanes: LaneCache;
  natalSigns: Readonly<Record<string, number>>;
  focusIdx: number;
  nowMs: number;
  pins: readonly { ms: number; glyph: string }[];
  knobLabel: string;
  dragging: boolean;
}

/** Redraws the track canvas (DPR-aware) whenever its inputs or the lane data change. */
export function useLaneTrackCanvas(canvasRef: RefObject<HTMLCanvasElement | null>, d: TrackCanvasInput): void {
  const { laneH, laneGap, height, narrow } = laneMetrics(d.width);
  const ticks = useMemo(() => computeTicks(d.state.view, d.width, d.state.zone), [d.state.view, d.width, d.state.zone]);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(d.width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawTrack(ctx, {
      W: d.width,
      H: height,
      view: d.state.view,
      bounds: d.state.bounds,
      cursorMs: d.state.cursorMs,
      nowMs: d.nowMs,
      ticks,
      colors: d.colors,
      hatch: makeHatch(ctx, d.colors.accent2),
      lanes: LANE_BODIES.map((body) => ({ body, resolvable: d.lanes.resolvable(body), entry: d.lanes.get(body), natalSign: d.natalSigns[body] ?? -1 })),
      laneH,
      laneGap,
      focusIdx: d.focusIdx,
      pins: d.pins,
      dragging: d.dragging,
      copy: { birth: t('trackBirth'), here: t('trackHere'), future: t('trackFuture'), tooFast: narrow ? t('laneTooFastShort') : t('laneTooFast'), knob: d.knobLabel },
    });
    // d.lanes.version signals that new lane data arrived.
  }, [canvasRef, d.width, height, d.state.view, d.state.bounds, d.state.cursorMs, d.nowMs, ticks, d.colors, d.lanes, d.lanes.version, laneH, laneGap, d.focusIdx, d.pins, d.dragging, d.knobLabel, narrow, d.natalSigns]);
}

/** A hover tooltip over a lane segment. */
export interface LaneTip {
  x: number;
  y: number;
  text: string;
}

/** Hover tooltip for lanes: "♄ Saturn in Pisces · 7 Mar 2025 → 1 Jun 2027 · back in its birth sign". */
export function useLaneTip(d: Pick<TrackCanvasInput, 'state' | 'width' | 'lanes' | 'natalSigns' | 'focusIdx'>): { tip: LaneTip | null; onHover: (e: PointerEvent<HTMLCanvasElement>) => void; clear: () => void } {
  const [tip, setTip] = useState<LaneTip | null>(null);
  const { laneH, laneGap } = laneMetrics(d.width);
  const onHover = (e: PointerEvent<HTMLCanvasElement>): void => {
    const rect = e.currentTarget.getBoundingClientRect();
    const row = Math.floor((e.clientY - rect.top - TICK_H - LANE_TOP_GAP) / (laneH + laneGap));
    const body = LANE_BODIES[row];
    const entry = body && d.lanes.resolvable(body) ? d.lanes.get(body) : undefined;
    const at = xToTime(e.clientX - rect.left, d.state.view, d.width);
    const seg = entry?.segments.find((s) => at >= s.start.getTime() && at < s.end.getTime());
    if (!body || !seg) {
      setTip(null);
      return;
    }
    const zone = d.state.zone;
    const base = t('laneTip', { body: t(`planet${body}`), sign: signNameOf(seg.signIndex), from: zonedDateTime(Math.max(seg.start.getTime(), d.state.bounds.minMs), zone).shortDate, to: zonedDateTime(seg.end.getTime(), zone).shortDate });
    const text = `${laneGlyph(body)} ${base}${d.natalSigns[body] === seg.signIndex ? t('laneTipBirth') : ''}${seg.signIndex === d.focusIdx ? t('laneTipFocus') : ''}`;
    setTip({ x: e.clientX - rect.left, y: laneY(row, laneH, laneGap) - 30, text });
  };
  return { tip, onHover, clear: () => setTip(null) };
}
