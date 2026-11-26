import { norm360 } from '../astro/angles';

/** A point in an SVG viewBox (y grows downward). */
export interface ChartPoint {
  readonly x: number;
  readonly y: number;
}

/**
 * Wheel angle: 0° at 3 o’clock, increasing counter-clockwise, with y up.
 * The ascendant stays at 180° (9 o’clock). Adding longitude moves downward
 * from there, which is counter-clockwise, so the midheaven lands near the top.
 */
export function longitudeToWheelAngle(longitude: number, ascendantLongitude: number): number {
  return norm360(180 + (longitude - ascendantLongitude));
}

/** Polar point for a wheel angle. 180° is 9 o’clock; 90° is 12 o’clock. */
export function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number): ChartPoint {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy - radius * Math.sin(rad) };
}

/**
 * Spreads sorted ecliptic longitudes so neighbours stay at least `minSep` degrees apart.
 * Input must be sorted ascending. The result keeps that order, is deterministic, and
 * uses equal spacing only when `n * minSep` cannot fit on the circle.
 */
export function spreadLongitudes(sortedLongitudes: readonly number[], minSep: number): number[] {
  // Inputs may be unwrapped past 360 (ascending); normalise only the output.
  const normed = [...sortedLongitudes];
  const count = normed.length;
  if (count <= 1) return normed;
  if (count * minSep > 360) return equalSpace(normed);
  return fitChain(pushForward(normed, minSep), minSep).map((value) => norm360(value));
}

function pushForward(normed: readonly number[], minSep: number): number[] {
  return normed.reduce<number[]>((placed, value, index) => {
    if (index === 0) return [value];
    const prev = placed[index - 1] ?? value;
    return [...placed, value < prev + minSep ? prev + minSep : value];
  }, []);
}

function fitChain(unwrapped: readonly number[], minSep: number): number[] {
  const count = unwrapped.length;
  const start = unwrapped[0] ?? 0;
  const limit = start + 360 - minSep;
  const last = unwrapped[count - 1] ?? start;
  if (last <= limit + 1e-9) return [...unwrapped];
  const capped = unwrapped.map((value, index) => Math.min(value, limit - (count - 1 - index) * minSep));
  return capped.reduce<number[]>((placed, value, index) => {
    if (index === 0) return [value];
    const prev = placed[index - 1] ?? value;
    const cap = limit - (count - 1 - index) * minSep;
    return [...placed, Math.min(Math.max(value, prev + minSep), cap)];
  }, []);
}

function equalSpace(normed: readonly number[]): number[] {
  const sep = 360 / normed.length;
  const start = normed[0] ?? 0;
  return normed.map((_, index) => norm360(start + index * sep));
}

export interface WheelPlacement {
  readonly id: string;
  readonly longitude: number;
  readonly displayLongitude: number;
  readonly angle: number;
  readonly displayAngle: number;
}

/** Places bodies on the wheel. Output follows input order; spreading uses longitude order. */
export function placeOnWheel(
  bodies: readonly { readonly id: string; readonly longitude: number }[],
  ascendant: number,
  minSep: number,
): WheelPlacement[] {
  const indexed = bodies.map((body, index) => ({ body, index }));
  const byLon = [...indexed].sort((a, b) => norm360(a.body.longitude) - norm360(b.body.longitude) || a.index - b.index);
  // Start the chain just after the widest empty arc, so clusters straddling 0° (e.g. 359° and 1°) are neighbours.
  const startAt = widestGapEnd(byLon.map((item) => norm360(item.body.longitude)));
  const sorted = [...byLon.slice(startAt), ...byLon.slice(0, startAt)];
  const first = norm360(sorted[0]?.body.longitude ?? 0);
  const unwrapped = sorted.map((item) => {
    const lon = norm360(item.body.longitude);
    return lon < first ? lon + 360 : lon;
  });
  const spread = spreadLongitudes(unwrapped, minSep);
  const slots: (WheelPlacement | undefined)[] = new Array(bodies.length);
  sorted.forEach((item, index) => {
    const displayLongitude = spread[index] ?? item.body.longitude;
    slots[item.index] = {
      id: item.body.id,
      longitude: item.body.longitude,
      displayLongitude,
      angle: longitudeToWheelAngle(item.body.longitude, ascendant),
      displayAngle: longitudeToWheelAngle(displayLongitude, ascendant),
    };
  });
  return slots.flatMap((slot) => (slot ? [slot] : []));
}

/** Index of the element that follows the widest gap between consecutive sorted longitudes (wrapping at 360°). */
export function widestGapEnd(sortedLongitudes: readonly number[]): number {
  let best = 0;
  let bestGap = -1;
  sortedLongitudes.forEach((lon, i) => {
    const prev = sortedLongitudes[(i - 1 + sortedLongitudes.length) % sortedLongitudes.length] ?? lon;
    const gap = norm360(lon - prev) || (sortedLongitudes.length === 1 ? 360 : 0);
    if (gap > bestGap) {
      bestGap = gap;
      best = i;
    }
  });
  return best;
}

/** North Indian chart in a 400×400 viewBox. House 1 is the top diamond; houses run counter-clockwise. */
export interface NorthHouseGeometry {
  readonly house: number;
  readonly points: readonly ChartPoint[];
  readonly anchor: ChartPoint;
  readonly rashiAnchor: ChartPoint;
}

const NORTH_UNIT = 100;
const NORTH_CENTER = { x: 200, y: 200 };

const NORTH_RAW: readonly (readonly (readonly [number, number])[])[] = [
  [[2, 0], [3, 1], [2, 2], [1, 1]],
  [[0, 0], [2, 0], [1, 1]],
  [[0, 0], [0, 2], [1, 1]],
  [[0, 2], [1, 1], [2, 2], [1, 3]],
  [[0, 2], [0, 4], [1, 3]],
  [[0, 4], [2, 4], [1, 3]],
  [[2, 4], [1, 3], [2, 2], [3, 3]],
  [[2, 4], [4, 4], [3, 3]],
  [[4, 4], [4, 2], [3, 3]],
  [[4, 2], [3, 3], [2, 2], [3, 1]],
  [[4, 2], [4, 0], [3, 1]],
  [[4, 0], [2, 0], [3, 1]],
];

export function northIndianHouses(): readonly NorthHouseGeometry[] {
  return NORTH_RAW.map((raw, index) => {
    const points = raw.map(([x, y]) => ({ x: x * NORTH_UNIT, y: y * NORTH_UNIT }));
    const anchor = centroid(points);
    return { house: index + 1, points, anchor, rashiAnchor: towardOuter(points, anchor) };
  });
}

function centroid(points: readonly ChartPoint[]): ChartPoint {
  const count = points.length || 1;
  const sum = points.reduce((acc, point) => ({ x: acc.x + point.x, y: acc.y + point.y }), { x: 0, y: 0 });
  return { x: sum.x / count, y: sum.y / count };
}

function towardOuter(points: readonly ChartPoint[], anchor: ChartPoint): ChartPoint {
  let outer = points[0] ?? anchor;
  let best = -1;
  for (const point of points) {
    const dist = (point.x - NORTH_CENTER.x) ** 2 + (point.y - NORTH_CENTER.y) ** 2;
    if (dist > best) {
      best = dist;
      outer = point;
    }
  }
  return { x: anchor.x + (outer.x - anchor.x) * 0.62, y: anchor.y + (outer.y - anchor.y) * 0.62 };
}

export interface GridCell {
  readonly col: number;
  readonly row: number;
}

/** Fixed South Indian signs: Pisces is top-left, then clockwise. Index 0 is Aries. */
const SOUTH_CELLS: readonly GridCell[] = [
  { col: 1, row: 0 },
  { col: 2, row: 0 },
  { col: 3, row: 0 },
  { col: 3, row: 1 },
  { col: 3, row: 2 },
  { col: 3, row: 3 },
  { col: 2, row: 3 },
  { col: 1, row: 3 },
  { col: 0, row: 3 },
  { col: 0, row: 2 },
  { col: 0, row: 1 },
  { col: 0, row: 0 },
];

export function southIndianCell(signIndex: number): GridCell {
  const cell = SOUTH_CELLS[((signIndex % 12) + 12) % 12];
  return cell ?? { col: 0, row: 0 };
}

export function pointsAttr(points: readonly ChartPoint[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(' ');
}
