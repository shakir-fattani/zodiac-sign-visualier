import type { CanvasColors } from '../../hooks/useCanvasColors';
import type { ScaleBounds, ScaleView } from '../../lib/timeScale';
import { GLYPH_FONT, UI_FONT } from './drawLanes';

/** Horizontal padding of the life bar. */
export const LIFE_PAD = 16;
/** Bar geometry. */
const BAR_Y = 22;
const BAR_H = 14;

/** Everything the 100-year life bar draws. */
export interface LifeBarScene {
  W: number;
  H: number;
  bounds: ScaleBounds;
  birthMs: number;
  yearMs: number;
  view: ScaleView;
  cursorMs: number;
  nowMs: number;
  colors: CanvasColors;
  hatch: CanvasPattern | null;
  pins: readonly { ms: number; glyph: string }[];
  dragging: boolean;
  ageZeroLabel: string;
}

/** x of a time on the life bar. */
export function lifeX(t: number, W: number, bounds: ScaleBounds): number {
  return LIFE_PAD + ((t - bounds.minMs) / (bounds.maxMs - bounds.minMs)) * (W - 2 * LIFE_PAD);
}

/** Time at x on the life bar (clamped to the lifetime). */
export function lifeTime(x: number, W: number, bounds: ScaleBounds): number {
  const t = bounds.minMs + ((x - LIFE_PAD) / (W - 2 * LIFE_PAD)) * (bounds.maxMs - bounds.minMs);
  return Math.min(bounds.maxMs, Math.max(bounds.minMs, t));
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBar(ctx: CanvasRenderingContext2D, s: LifeBarScene, xn: number): void {
  ctx.fillStyle = s.colors.future;
  roundRectPath(ctx, LIFE_PAD, BAR_Y, s.W - 2 * LIFE_PAD, BAR_H, 7);
  ctx.fill();
  ctx.save();
  roundRectPath(ctx, LIFE_PAD, BAR_Y, s.W - 2 * LIFE_PAD, BAR_H, 7);
  ctx.clip();
  if (s.hatch) {
    ctx.fillStyle = s.hatch;
    ctx.fillRect(xn, BAR_Y, s.W - LIFE_PAD - xn, BAR_H);
  }
  ctx.fillStyle = s.colors.accent;
  ctx.fillRect(LIFE_PAD, BAR_Y, xn - LIFE_PAD, BAR_H);
  ctx.restore();
}

function drawAges(ctx: CanvasRenderingContext2D, s: LifeBarScene): void {
  const step = s.W < 420 ? 25 : 10;
  ctx.font = `600 10px ${UI_FONT}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  for (let a = 0; a <= 100; a += step) {
    const x = lifeX(s.birthMs + a * s.yearMs, s.W, s.bounds);
    ctx.fillStyle = s.colors.muted;
    ctx.fillRect(Math.round(x), BAR_Y + BAR_H + 1, 1, 4);
    ctx.fillText(a === 0 ? s.ageZeroLabel : String(a), Math.min(s.W - 10, Math.max(16, x)), BAR_Y + BAR_H + 7);
  }
}

function drawWindowAndKnob(ctx: CanvasRenderingContext2D, s: LifeBarScene): void {
  const wx0 = lifeX(Math.max(s.bounds.minMs, s.view.startMs), s.W, s.bounds);
  const wx1 = lifeX(Math.min(s.bounds.maxMs, s.view.startMs + s.view.spanMs), s.W, s.bounds);
  const w = Math.max(4, wx1 - wx0);
  ctx.strokeStyle = s.colors.ink;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 2]);
  ctx.strokeRect(Math.min(wx0, s.W - LIFE_PAD - w) - 0.5, BAR_Y - 4, w + 1, BAR_H + 8);
  ctx.setLineDash([]);
  const xp = lifeX(s.cursorMs, s.W, s.bounds);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = s.colors.knob;
  ctx.beginPath();
  ctx.arc(xp, BAR_Y + BAR_H / 2, s.dragging ? 14 : 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = s.colors.knobInk;
  ctx.beginPath();
  ctx.arc(xp, BAR_Y + BAR_H / 2, 4, 0, Math.PI * 2);
  ctx.fill();
}

/** Draws the 100-year life bar: ages, lived fill vs hatched future, "now", milestone glyphs, window bracket, knob. */
export function drawLifeBar(ctx: CanvasRenderingContext2D, s: LifeBarScene): void {
  ctx.clearRect(0, 0, s.W, s.H);
  const xn = lifeX(s.nowMs, s.W, s.bounds);
  drawBar(ctx, s, xn);
  drawAges(ctx, s);
  ctx.font = `11px ${GLYPH_FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  for (const pin of s.pins) {
    ctx.fillStyle = s.colors.accent2;
    ctx.fillText(pin.glyph, lifeX(pin.ms, s.W, s.bounds), BAR_Y - 4);
  }
  ctx.fillStyle = s.colors.today;
  ctx.fillRect(Math.round(xn) - 1, BAR_Y - 2, 2, BAR_H + 4);
  drawWindowAndKnob(ctx, s);
  ctx.textAlign = 'left';
}
