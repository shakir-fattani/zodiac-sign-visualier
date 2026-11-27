import { signNameOf } from '../../astro/angles';
import type { LaneBody } from '../../astro/moment';
import type { CanvasColors } from '../../hooks/useCanvasColors';
import type { LaneEntry } from '../../hooks/useLaneCache';
import { signGlyph } from '../../lib/signs';
import { inkFor, signColor } from '../../lib/skyPalette';
import { timeToX, type ScaleView } from '../../lib/timeScale';

/** Fonts used on the canvases. */
export const UI_FONT = '"Instrument Sans", system-ui, sans-serif';
export const GLYPH_FONT = '"Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "DejaVu Sans", sans-serif';

/** Height of the tick + knob band above the lanes. */
export const TICK_H = 54;
/** Gap between the band and the first lane. */
export const LANE_TOP_GAP = 6;

/** One lane row to draw. */
export interface LaneRow {
  body: LaneBody;
  resolvable: boolean;
  entry: LaneEntry | undefined;
  natalSign: number;
}

/** Shared lane drawing parameters. */
export interface LaneDraw {
  ctx: CanvasRenderingContext2D;
  W: number;
  view: ScaleView;
  colors: CanvasColors;
  laneH: number;
  laneGap: number;
  focusIdx: number;
  tooFast: string;
}

/** Top y of lane `row`. */
export function laneY(row: number, laneH: number, laneGap: number): number {
  return TICK_H + LANE_TOP_GAP + row * (laneH + laneGap);
}

function drawHiddenLane(d: LaneDraw, y: number): void {
  const { ctx } = d;
  ctx.fillStyle = d.colors.muted;
  ctx.globalAlpha = 0.8;
  ctx.font = `italic 10px ${UI_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(d.tooFast, 8, y + d.laneH / 2 + 0.5);
  ctx.globalAlpha = 1;
}

function segmentText(d: LaneDraw, signIdx: number, w: number, isNatal: boolean, inFocus: boolean): { text: string; font: string } | null {
  if (w <= 15) return null;
  const name = signNameOf(signIdx);
  const glyph = signGlyph(name);
  if (w > 84) return { text: `${inFocus ? '◉ ' : ''}${glyph} ${name}${isNatal ? ' ★' : ''}`, font: `600 ${d.laneH - 3}px ${UI_FONT}` };
  if (inFocus && w > 30) return { text: `◉ ${glyph}`, font: `700 ${d.laneH - 3}px ${UI_FONT}` };
  return { text: glyph, font: `${d.laneH - 2}px ${GLYPH_FONT}` };
}

function drawSegment(d: LaneDraw, y: number, x0: number, x1: number, signIdx: number, isNatal: boolean): void {
  const { ctx, laneH } = d;
  const inFocus = signIdx === d.focusIdx;
  const color = signColor(signIdx);
  ctx.globalAlpha = inFocus ? 1 : 0.38;
  ctx.fillStyle = color;
  ctx.fillRect(x0, y, Math.max(0.6, x1 - x0 - 0.6), laneH);
  ctx.globalAlpha = 1;
  if (inFocus) {
    // The focus mark is a thick bar under the segment plus a ◉ in its label: never colour alone.
    ctx.fillStyle = d.colors.ink;
    ctx.fillRect(x0, y + laneH, Math.max(1, x1 - x0 - 0.6), Math.min(3, d.laneGap));
  }
  if (isNatal) {
    ctx.strokeStyle = d.colors.ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0 + 0.75, y + 0.75, Math.max(0.5, x1 - x0 - 2.1), laneH - 1.5);
  }
  const label = segmentText(d, signIdx, x1 - x0, isNatal, inFocus);
  if (!label) return;
  ctx.font = label.font;
  ctx.fillStyle = inkFor(color);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.text, (x0 + x1) / 2, y + laneH / 2 + 0.5);
}

/** Draws one lane: sign-coloured segments (focus underlined, others dimmed, birth sign outlined), or a "too fast" note. */
export function drawLane(d: LaneDraw, row: number, lane: LaneRow): void {
  const y = laneY(row, d.laneH, d.laneGap);
  if (!lane.resolvable) {
    drawHiddenLane(d, y);
    return;
  }
  d.ctx.fillStyle = d.colors.surface2;
  d.ctx.fillRect(0, y, d.W, d.laneH);
  if (!lane.entry) return;
  for (const s of lane.entry.segments) {
    const x0 = Math.max(0, timeToX(s.start.getTime(), d.view, d.W));
    const x1 = Math.min(d.W, timeToX(s.end.getTime(), d.view, d.W));
    if (x1 <= 0 || x0 >= d.W || x1 - x0 < 0.3) continue;
    drawSegment(d, y, x0, x1, s.signIndex, s.signIndex === lane.natalSign);
  }
}
