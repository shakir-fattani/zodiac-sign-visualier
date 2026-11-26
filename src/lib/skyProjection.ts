import type { HorizontalPosition } from '../astro/sky';

/** Default horizon radius in user units (SVG px). */
export const DEFAULT_SKY_R = 200;
/** Outer annulus radius factor for below-horizon objects. */
export const ANNULUS_OUTER_FACTOR = 1.15;

const COMPASS16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'] as const;

function norm360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/** Maps altitude to radial distance: zenith at 0, horizon at `R`, annulus up to `1.15R`. */
export function radiusForAltitude(altitude: number, R: number): number | null {
  if (altitude > 90) return null;
  if (altitude >= 0) return (R * (90 - altitude)) / 90;
  if (altitude < -90) return null;
  return R * (1 + ((ANNULUS_OUTER_FACTOR - 1) * -altitude) / 90);
}

/**
 * Azimuthal-equidistant projection with north up and east on the left (as when looking up at the sky).
 * Returns canvas coordinates relative to the zenith centre.
 */
export function altAzToXY(
  azimuth: number,
  altitude: number,
  viewRotationDeg: number,
  R: number,
  showBelowHorizon: boolean,
): { x: number; y: number; belowHorizon: boolean } | null {
  const belowHorizon = altitude < 0;
  if (belowHorizon && !showBelowHorizon) return null;
  const r = radiusForAltitude(altitude, R);
  if (r === null) return null;
  const azRad = ((azimuth - viewRotationDeg) * Math.PI) / 180;
  const x = -r * Math.sin(azRad);
  const y = -r * Math.cos(azRad);
  return { x, y, belowHorizon };
}

/** Applies an extra rotation (degrees) to a point around the origin. */
export function rotatePoint(x: number, y: number, deg: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return { x: x * c - y * s, y: x * s + y * c };
}

/** Sixteen-point compass label for an azimuth in degrees. */
export function azimuth16(azimuth: number): (typeof COMPASS16)[number] {
  const idx = Math.round(norm360(azimuth) / 22.5) % 16;
  return COMPASS16[idx] ?? 'N';
}

/** Azimuth as degrees plus sixteen-point label, e.g. `231° SW`. */
export function formatAzimuth(azimuth: number): string {
  return `${Math.round(norm360(azimuth))}° ${azimuth16(azimuth)}`;
}

export interface LabelRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Deterministic label nudge: separates overlapping boxes by sorting ids and pushing apart. */
export function nudgeLabels(items: readonly LabelRect[], maxPasses = 8): Map<string, { x: number; y: number }> {
  const sorted = [...items].sort((a, b) => a.id.localeCompare(b.id));
  const pos = new Map<string, { x: number; y: number }>(sorted.map((i) => [i.id, { x: i.x, y: i.y }]));
  for (let pass = 0; pass < maxPasses; pass += 1) {
    let moved = false;
    for (let i = 0; i < sorted.length; i += 1) {
      for (let j = i + 1; j < sorted.length; j += 1) {
        const a = sorted[i];
        const b = sorted[j];
        if (!a || !b) continue;
        const pa = pos.get(a.id);
        const pb = pos.get(b.id);
        if (!pa || !pb) continue;
        const overlapX = a.w / 2 + b.w / 2 - Math.abs(pa.x - pb.x);
        const overlapY = a.h / 2 + b.h / 2 - Math.abs(pa.y - pb.y);
        if (overlapX > 0 && overlapY > 0) {
          const push = (overlapX < overlapY ? overlapX : overlapY) / 2 + 0.5;
          const dx = pa.x - pb.x || (a.id < b.id ? -1 : 1);
          const dy = pa.y - pb.y || 0;
          const len = Math.hypot(dx, dy) || 1;
          pos.set(a.id, { x: pa.x + (push * dx) / len, y: pa.y + (push * dy) / len });
          pos.set(b.id, { x: pb.x - (push * dx) / len, y: pb.y - (push * dy) / len });
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  return pos;
}

export interface EclipticHorizonPoint {
  longitude: number;
  position: HorizontalPosition;
}

export interface EclipticSegment {
  kind: 'above' | 'below';
  /** Indices into the input `points` array. */
  indices: number[];
}

/** Splits an ecliptic polyline wherever it crosses the horizon or visibility toggles. */
export function splitEclipticAtHorizon(
  points: readonly EclipticHorizonPoint[],
  showBelowHorizon: boolean,
): EclipticSegment[] {
  const segments: EclipticSegment[] = [];
  let current: EclipticSegment | null = null;
  const flush = (): void => {
    if (current && current.indices.length > 0) segments.push(current);
    current = null;
  };

  points.forEach((pt, index) => {
    const isBelow = pt.position.altitude < 0;
    const kind = isBelow ? 'below' : 'above';
    if (isBelow && !showBelowHorizon) {
      flush();
      return;
    }
    if (!current || current.kind !== kind) {
      flush();
      current = { kind, indices: [index] };
    } else {
      current.indices.push(index);
    }
  });
  flush();
  return segments;
}

/** Converts horizon points to SVG `points` strings using {@link altAzToXY}. */
export function eclipticSegmentsToPolylines(
  points: readonly EclipticHorizonPoint[],
  viewRotationDeg: number,
  R: number,
  showBelowHorizon: boolean,
): { sky: string[]; annulus: string[] } {
  const sky: string[] = [];
  const annulus: string[] = [];
  let skyBuf: string[] = [];
  let annBuf: string[] = [];

  const flush = (): void => {
    if (skyBuf.length > 0) {
      sky.push(skyBuf.join(' '));
      skyBuf = [];
    }
    if (annBuf.length > 0) {
      annulus.push(annBuf.join(' '));
      annBuf = [];
    }
  };

  for (const pt of points) {
    const mapped = altAzToXY(pt.position.azimuth, pt.position.altitude, viewRotationDeg, R, showBelowHorizon);
    if (!mapped) {
      flush();
      continue;
    }
    const coord = `${mapped.x},${mapped.y}`;
    if (mapped.belowHorizon) {
      if (skyBuf.length > 0) flush();
      annBuf.push(coord);
    } else {
      if (annBuf.length > 0) flush();
      skyBuf.push(coord);
    }
  }
  flush();
  return { sky, annulus };
}
/**
 * SVG angle (degrees, clockwise from +x, y down) of ecliptic longitude `lon` on an astrolabe rete turned so the
 * ascendant sits at 9 o'clock, with the zodiac running counter-clockwise like the chart wheel. `viewRotationDeg` is
 * the user's manual rotation.
 */
export function astrolabeAngle(lon: number, ascendant: number, viewRotationDeg = 0): number {
  return (((180 + ascendant - lon + viewRotationDeg) % 360) + 360) % 360;
}

/** Point at radius `r` and SVG angle `angleDeg` around (cx, cy). */
export function pointAtAngle(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const a = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

/**
 * Assigns each longitude a track level (0 = outermost) so that bodies closer than `minSepDeg` on the same level are
 * pushed inwards. Deterministic: processes longitudes in ascending order; returns levels in input order.
 */
export function stackLevels(longitudes: readonly number[], minSepDeg: number, maxLevels: number): number[] {
  const order = longitudes.map((lon, i) => ({ lon: ((lon % 360) + 360) % 360, i })).sort((a, b) => a.lon - b.lon || a.i - b.i);
  const lastOnLevel: number[] = [];
  const levels = new Array<number>(longitudes.length).fill(0);
  for (const { lon, i } of order) {
    let level = 0;
    while (level < maxLevels - 1 && lastOnLevel[level] !== undefined && lon - (lastOnLevel[level] ?? 0) < minSepDeg) level += 1;
    lastOnLevel[level] = lon;
    levels[i] = level;
  }
  return levels;
}
