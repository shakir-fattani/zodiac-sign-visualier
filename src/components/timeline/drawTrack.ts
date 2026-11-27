import type { CanvasColors } from '../../hooks/useCanvasColors';
import { inkFor } from '../../lib/skyPalette';
import { clamp, timeToX, type ScaleBounds, type ScaleView, type Ticks } from '../../lib/timeScale';
import { drawLane, GLYPH_FONT, LANE_TOP_GAP, TICK_H, UI_FONT, type LaneDraw, type LaneRow } from './drawLanes';

/** Knob geometry on the track. */
export const KNOB_Y = 33;
export const KNOB_R = 13;

/** Copy drawn on the track canvas. */
export interface TrackCopy {
  birth: string;
  here: string;
  future: string;
  tooFast: string;
  knob: string;
}

/** Everything needed to draw the lane track. */
export interface TrackScene {
  W: number;
  H: number;
  view: ScaleView;
  bounds: ScaleBounds;
  cursorMs: number;
  nowMs: number;
  ticks: Ticks;
  colors: CanvasColors;
  hatch: CanvasPattern | null;
  lanes: readonly LaneRow[];
  laneH: number;
  laneGap: number;
  focusIdx: number;
  pins: readonly { ms: number; glyph: string }[];
  dragging: boolean;
  copy: TrackCopy;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const solidHex = (c: string): string => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#888888');

function drawBackground(ctx: CanvasRenderingContext2D, s: TrackScene, xb: number, xe: number, xn: number): void {
  ctx.fillStyle = s.colors.out;
  if (xb > 0) ctx.fillRect(0, 0, xb, s.H);
  if (xe < s.W) ctx.fillRect(xe, 0, s.W - xe, s.H);
  const l0 = Math.max(0, xb);
  const l1 = clamp(xn, 0, s.W);
  ctx.fillStyle = s.colors.lived;
  if (l1 > l0) ctx.fillRect(l0, 18, l1 - l0, TICK_H - 18);
  const f0 = clamp(xn, 0, s.W);
  const f1 = clamp(xe, 0, s.W);
  if (f1 > f0) {
    ctx.fillStyle = s.colors.future;
    ctx.fillRect(f0, 18, f1 - f0, TICK_H - 18);
    if (s.hatch) {
      ctx.fillStyle = s.hatch;
      ctx.fillRect(f0, 18, f1 - f0, TICK_H - 18);
    }
  }
}

function drawTicks(ctx: CanvasRenderingContext2D, s: TrackScene): void {
  ctx.strokeStyle = s.colors.faint;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const t of s.ticks.minor) {
    const x = Math.round(timeToX(t, s.view, s.W)) + 0.5;
    ctx.moveTo(x, TICK_H - 6);
    ctx.lineTo(x, TICK_H);
  }
  ctx.stroke();
  ctx.font = `500 11px ${UI_FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  for (const tick of s.ticks.major) {
    const x = Math.round(timeToX(tick.t, s.view, s.W)) + 0.5;
    ctx.strokeStyle = s.colors.faint;
    ctx.beginPath();
    ctx.moveTo(x, 3);
    ctx.lineTo(x, s.H);
    ctx.stroke();
    ctx.fillStyle = s.colors.muted;
    ctx.fillText(tick.label, x + 4, 13);
  }
}

function drawPins(ctx: CanvasRenderingContext2D, s: TrackScene): void {
  ctx.font = `12px ${GLYPH_FONT}`;
  ctx.textAlign = 'center';
  for (const pin of s.pins) {
    const x = timeToX(pin.ms, s.view, s.W);
    if (x < -10 || x > s.W + 10) continue;
    ctx.strokeStyle = s.colors.accent2;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(x, 44);
    ctx.lineTo(x, s.H);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = s.colors.accent2;
    ctx.fillText(pin.glyph, x, 50);
  }
  ctx.textAlign = 'left';
}

function drawMarker(ctx: CanvasRenderingContext2D, s: TrackScene, x: number, color: string, text: string, hidePill: boolean): void {
  if (x < -1 || x > s.W + 1) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, 16);
  ctx.lineTo(x, s.H);
  ctx.stroke();
  if (hidePill) return;
  ctx.font = `700 10px ${UI_FONT}`;
  const tw = ctx.measureText(text).width + 12;
  const bx = clamp(x - tw / 2, 0, s.W - tw);
  ctx.fillStyle = color;
  roundRect(ctx, bx, 2, tw, 15, 7.5);
  ctx.fill();
  ctx.fillStyle = inkFor(solidHex(color));
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + 6, 10);
}

function drawKnob(ctx: CanvasRenderingContext2D, s: TrackScene, xp: number): void {
  ctx.strokeStyle = s.colors.knob;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(xp, KNOB_Y);
  ctx.lineTo(xp, s.H);
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = s.colors.knob;
  ctx.beginPath();
  ctx.arc(xp, KNOB_Y, s.dragging ? KNOB_R + 3 : KNOB_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = s.colors.knobInk;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const dx of [-4, 0, 4]) {
    ctx.moveTo(xp + dx, KNOB_Y - 5);
    ctx.lineTo(xp + dx, KNOB_Y + 5);
  }
  ctx.stroke();
  drawKnobPill(ctx, s, xp);
}

function drawKnobPill(ctx: CanvasRenderingContext2D, s: TrackScene, xp: number): void {
  ctx.font = `700 11px ${UI_FONT}`;
  const tw = ctx.measureText(s.copy.knob).width + 14;
  const right = xp + KNOB_R + 6 + tw < s.W;
  const bx = right ? xp + KNOB_R + 6 : Math.max(0, xp - KNOB_R - 6 - tw);
  ctx.fillStyle = s.colors.ink;
  roundRect(ctx, bx, KNOB_Y - 10, tw, 20, 10);
  ctx.fill();
  ctx.fillStyle = s.colors.surface;
  ctx.textBaseline = 'middle';
  ctx.fillText(s.copy.knob, bx + 7, KNOB_Y + 0.5);
}

function drawEdgeArrow(ctx: CanvasRenderingContext2D, s: TrackScene, left: boolean): void {
  ctx.fillStyle = s.colors.knob;
  ctx.beginPath();
  if (left) {
    ctx.moveTo(3, KNOB_Y);
    ctx.lineTo(15, KNOB_Y - 9);
    ctx.lineTo(15, KNOB_Y + 9);
  } else {
    ctx.moveTo(s.W - 3, KNOB_Y);
    ctx.lineTo(s.W - 15, KNOB_Y - 9);
    ctx.lineTo(s.W - 15, KNOB_Y + 9);
  }
  ctx.fill();
}

/** Draws the whole lane track: life-span shading, lived vs hatched future, ticks, lanes, pins, markers and the knob. */
export function drawTrack(ctx: CanvasRenderingContext2D, s: TrackScene): void {
  ctx.clearRect(0, 0, s.W, s.H);
  const xb = timeToX(s.bounds.minMs, s.view, s.W);
  const xe = timeToX(s.bounds.maxMs, s.view, s.W);
  const xn = timeToX(s.nowMs, s.view, s.W);
  drawBackground(ctx, s, xb, xe, xn);
  drawTicks(ctx, s);
  const lane: LaneDraw = { ctx, W: s.W, view: s.view, colors: s.colors, laneH: s.laneH, laneGap: s.laneGap, focusIdx: s.focusIdx, tooFast: s.copy.tooFast };
  s.lanes.forEach((row, i) => drawLane(lane, i, row));
  const f0 = clamp(xn, 0, s.W);
  const f1 = clamp(xe, 0, s.W);
  if (f1 > f0 && s.hatch) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = s.hatch;
    ctx.fillRect(f0, TICK_H + LANE_TOP_GAP, f1 - f0, s.H - TICK_H - LANE_TOP_GAP);
    ctx.globalAlpha = 1;
  }
  drawPins(ctx, s);
  const xp = timeToX(s.cursorMs, s.view, s.W);
  drawMarker(ctx, s, xb, s.colors.accent, s.copy.birth, false);
  drawMarker(ctx, s, xn, s.colors.today, s.copy.here, Math.abs(xp - xn) < 60);
  if (f1 - f0 > 120 && xp < f0 + 4) {
    ctx.fillStyle = s.colors.accent2;
    ctx.font = `700 10px ${UI_FONT}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(s.copy.future, f0 + 10, KNOB_Y + 0.5);
  }
  if (xp >= -2 && xp <= s.W + 2) drawKnob(ctx, s, xp);
  else drawEdgeArrow(ctx, s, xp < 0);
}

/** A diagonal hatch pattern for the future. */
const hatchCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasPattern | null>>();

/** A diagonal hatch pattern, memoised per context and colour (no offscreen canvas per frame). */
export function makeHatch(ctx: CanvasRenderingContext2D, color: string): CanvasPattern | null {
  const byColor = hatchCache.get(ctx) ?? new Map<string, CanvasPattern | null>();
  if (!hatchCache.has(ctx)) hatchCache.set(ctx, byColor);
  if (byColor.has(color)) return byColor.get(color) ?? null;
  const pattern = buildHatch(ctx, color);
  byColor.set(color, pattern);
  return pattern;
}

/**
 * Sizes a canvas for its CSS box at the device pixel ratio (capped at 2), only reallocating the backing store when the
 * size actually changes, and returns its 2D context with the DPR transform applied.
 */
export function sizedContext(canvas: HTMLCanvasElement, cssW: number, cssH: number): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(cssW * dpr);
  const h = Math.round(cssH * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

function buildHatch(ctx: CanvasRenderingContext2D, color: string): CanvasPattern | null {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 8;
  const g = c.getContext('2d');
  if (!g) return null;
  g.strokeStyle = color;
  g.globalAlpha = 0.5;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(-2, 10);
  g.lineTo(10, -2);
  g.stroke();
  return ctx.createPattern(c, 'repeat');
}
