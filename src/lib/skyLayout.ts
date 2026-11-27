/** Layout helpers for crowded sky views: push overlapping discs apart, place labels greedily, trim arrow lines. */

/** A disc at (x, y) with radius r. */
export interface Disc {
  id: string;
  x: number;
  y: number;
  r: number;
}

/**
 * Pushes overlapping discs apart (a few relaxation passes) and returns display positions by id. Discs move at most
 * as far as needed, so isolated bodies stay exactly where they are.
 */
export function separateDiscs(discs: readonly Disc[], passes = 6, gap = 2): Map<string, { x: number; y: number }> {
  const pos = discs.map((d) => ({ ...d }));
  for (let pass = 0; pass < passes; pass += 1) {
    for (let i = 0; i < pos.length; i += 1) {
      for (let j = i + 1; j < pos.length; j += 1) {
        const a = pos[i];
        const b = pos[j];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = a.r + b.r + gap;
        if (d >= min) continue;
        const push = (min - d) / 2;
        const ux = d > 0.02 ? dx / d : Math.cos(j);
        const uy = d > 0.02 ? dy / d : Math.sin(j);
        pos[i] = { ...a, x: a.x - ux * push, y: a.y - uy * push };
        pos[j] = { ...b, x: b.x + ux * push, y: b.y + uy * push };
      }
    }
  }
  return new Map(pos.map((p) => [p.id, { x: p.x, y: p.y }]));
}

/** An axis-aligned box. */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function overlaps(a: Box, b: Box): boolean {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

/** A label to place next to a disc. */
export interface LabelRequest {
  id: string;
  x: number;
  y: number;
  r: number;
  width: number;
  height: number;
  /** Always placed, even when every side collides (e.g. the selected object). */
  force?: boolean;
}

/** Where a label went. */
export interface PlacedLabel {
  dx: number;
  dy: number;
  anchor: 'start' | 'middle' | 'end';
}

/** Greedy label placement: try right, left, above, below; skip labels whose every side collides. */
export function placeLabels(requests: readonly LabelRequest[], obstacles: readonly Box[]): Map<string, PlacedLabel> {
  const taken = [...obstacles];
  const out = new Map<string, PlacedLabel>();
  const ordered = [...requests].sort((a, b) => Number(Boolean(b.force)) - Number(Boolean(a.force)));
  for (const q of ordered) {
    const { x, y, r, width: w, height: h } = q;
    const options: { place: PlacedLabel; box: Box }[] = [
      { place: { dx: r + 3, dy: h * 0.35, anchor: 'start' }, box: { x0: x + r + 2, y0: y - h / 2, x1: x + r + 3 + w, y1: y + h / 2 } },
      { place: { dx: -r - 3, dy: h * 0.35, anchor: 'end' }, box: { x0: x - r - 3 - w, y0: y - h / 2, x1: x - r - 2, y1: y + h / 2 } },
      { place: { dx: 0, dy: -r - 3, anchor: 'middle' }, box: { x0: x - w / 2, y0: y - r - 3 - h, x1: x + w / 2, y1: y - r - 2 } },
      { place: { dx: 0, dy: r + h, anchor: 'middle' }, box: { x0: x - w / 2, y0: y + r + 2, x1: x + w / 2, y1: y + r + 3 + h } },
    ];
    const free = options.find((o) => !taken.some((t) => overlaps(o.box, t)));
    const chosen = free ?? (q.force ? options[0] : undefined);
    if (!chosen) continue;
    taken.push(chosen.box);
    out.set(q.id, chosen.place);
  }
  return out;
}

/** The segment from (x1, y1) towards (x2, y2), with its end pulled back by `cut` (never more than 30 % of it). */
export function trimSegment(x1: number, y1: number, x2: number, y2: number, cut: number): { x1: number; y1: number; x2: number; y2: number; length: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy) || 1;
  const c = Math.min(length * 0.3, cut);
  return { x1, y1, x2: x2 - (dx / length) * c, y2: y2 - (dy / length) * c, length };
}
