import type { EclipticOnHorizon, HorizontalPosition } from '../astro/sky';
import { norm360 } from './skyWords';

/** Ecliptic samples as produced by `eclipticOnHorizon` (tropical longitudes, evenly spaced, 0 … 360). */
export type EclipticPoints = EclipticOnHorizon['points'];

function lerpAzimuth(a: number, b: number, t: number): number {
  const d = ((b - a + 540) % 360) - 180; // shortest way round
  return norm360(a + d * t);
}

/** Horizontal position of the ecliptic at a tropical longitude, interpolated between the frame's samples. */
export function eclipticPositionAt(points: EclipticPoints, tropicalLongitude: number): HorizontalPosition {
  const n = points.length - 1;
  const first = points[0];
  if (!first || n < 1) return first?.position ?? { azimuth: 0, altitude: -90 };
  const step = 360 / n;
  const lon = norm360(tropicalLongitude);
  const i = Math.min(n - 1, Math.floor(lon / step));
  const p0 = points[i]?.position ?? first.position;
  const p1 = points[i + 1]?.position ?? p0;
  const t = (lon - i * step) / step;
  return { azimuth: lerpAzimuth(p0.azimuth, p1.azimuth, t), altitude: p0.altitude + (p1.altitude - p0.altitude) * t };
}

/** Positions along one 30° sign of the ecliptic, from `startTropical`, every `stepDeg`. */
export function signArc(points: EclipticPoints, startTropical: number, stepDeg = 1.5): HorizontalPosition[] {
  const count = Math.max(1, Math.round(30 / stepDeg));
  return Array.from({ length: count + 1 }, (_, i) => eclipticPositionAt(points, startTropical + (i * 30) / count));
}

/** Tropical longitude where a sign starts in the chosen zodiac (sidereal signs are shifted by the ayanamsa). */
export function signStartTropical(signIndex: number, zodiac: 'tropical' | 'sidereal', ayanamsa: number): number {
  return norm360(signIndex * 30 + (zodiac === 'sidereal' ? ayanamsa : 0));
}

/** A run of consecutive positions on one side of the horizon. */
export interface ArcRun {
  below: boolean;
  positions: HorizontalPosition[];
}

/** Splits positions into runs above and below the horizon; neighbouring runs share their boundary point. */
export function arcRuns(positions: readonly HorizontalPosition[]): ArcRun[] {
  const runs: ArcRun[] = [];
  positions.forEach((p, i) => {
    const below = p.altitude < 0;
    const last = runs[runs.length - 1];
    if (last && last.below === below) {
      last.positions.push(p);
      return;
    }
    const prev = positions[i - 1];
    runs.push({ below, positions: prev ? [prev, p] : [p] });
  });
  return runs;
}
