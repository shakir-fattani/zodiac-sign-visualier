/** Plain-language classifications of sky positions (no i18n here: callers map the ids to strings). */

/** Eight-wind compass direction ids. */
export type Dir8 = 'north' | 'northEast' | 'east' | 'southEast' | 'south' | 'southWest' | 'west' | 'northWest';

/** The eight directions clockwise from north. */
export const DIR8: readonly Dir8[] = ['north', 'northEast', 'east', 'southEast', 'south', 'southWest', 'west', 'northWest'];

/** Short labels for the eight directions. */
export const DIR8_SHORT: Readonly<Record<Dir8, string>> = {
  north: 'N',
  northEast: 'NE',
  east: 'E',
  southEast: 'SE',
  south: 'S',
  southWest: 'SW',
  west: 'W',
  northWest: 'NW',
};

/** Normalises degrees into [0, 360). */
export function norm360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/** Nearest of the eight compass directions for an azimuth (degrees clockwise from north). */
export function dir8(azimuth: number): Dir8 {
  return DIR8[Math.round(norm360(azimuth) / 45) % 8] ?? 'north';
}

/** How high something is, in words. */
export type AltitudeBand = 'below' | 'low' | 'partway' | 'high' | 'overhead';

/** Altitude band: below the horizon, low (< 15°), partway (< 45°), high (< 80°), overhead. */
export function altitudeBand(altitude: number): AltitudeBand {
  if (altitude < 0) return 'below';
  if (altitude < 15) return 'low';
  if (altitude < 45) return 'partway';
  if (altitude < 80) return 'high';
  return 'overhead';
}

/** A position described for a sentence such as "Low in the south-west, 29° up". */
export interface PositionWords {
  band: AltitudeBand;
  dir: Dir8;
  /** Whole degrees above (or below) the horizon, always positive. */
  degrees: number;
}

/** Describes an azimuth/altitude for a plain-language sentence. */
export function describePosition(azimuth: number, altitude: number): PositionWords {
  return { band: altitudeBand(altitude), dir: dir8(azimuth), degrees: Math.round(Math.abs(altitude)) };
}

/** Whether an object is climbing, at its highest, sinking, or below the horizon. */
export type MotionState = 'rising' | 'high' | 'setting' | 'belowRising' | 'belowSet';

const MERIDIAN_TOLERANCE_DEG = 10;
const HIGH_ALTITUDE_DEG = 60;

/**
 * Motion from the azimuth alone (no second sky computation): east of the meridian an object is climbing, west of it
 * sinking; near the meridian or very high it is "high". Below the horizon, the eastern half is about to rise.
 */
export function motionState(azimuth: number, altitude: number): MotionState {
  const a = norm360(azimuth);
  const east = a > 0 && a < 180;
  if (altitude < 0) return east ? 'belowRising' : 'belowSet';
  const nearMeridian = Math.abs(a - 180) < MERIDIAN_TOLERANCE_DEG || a < MERIDIAN_TOLERANCE_DEG || a > 360 - MERIDIAN_TOLERANCE_DEG;
  if (nearMeridian || altitude >= HIGH_ALTITUDE_DEG) return 'high';
  return east ? 'rising' : 'setting';
}

/** Named Moon phases. */
export type MoonPhaseName =
  | 'new'
  | 'waxingCrescent'
  | 'firstQuarter'
  | 'waxingGibbous'
  | 'full'
  | 'waningGibbous'
  | 'lastQuarter'
  | 'waningCrescent';

/** Phase name from the Moon's phase angle (0 = new, 180 = full, increasing while waxing). */
export function moonPhaseName(phaseAngle: number): MoonPhaseName {
  const p = norm360(phaseAngle);
  if (p < 10 || p > 350) return 'new';
  if (p < 80) return 'waxingCrescent';
  if (p < 100) return 'firstQuarter';
  if (p < 170) return 'waxingGibbous';
  if (p < 190) return 'full';
  if (p < 260) return 'waningGibbous';
  if (p < 280) return 'lastQuarter';
  return 'waningCrescent';
}

/** How easy a star is to see. */
export type BrightnessBand = 'brightest' | 'bright' | 'dark' | 'faint';

/** Brightness band from visual magnitude. */
export function brightnessBand(mag: number): BrightnessBand {
  if (mag < 0.5) return 'brightest';
  if (mag < 1.5) return 'bright';
  if (mag < 2.5) return 'dark';
  return 'faint';
}

/**
 * SVG path for the lit part of a Moon disc at (cx, cy) with radius r. Phase 0 = new, 180 = full; while waxing the lit
 * limb is on the right.
 */
export function moonLitPath(cx: number, cy: number, r: number, phaseAngle: number): string {
  const p = norm360(phaseAngle);
  const k = (1 - Math.cos((p * Math.PI) / 180)) / 2;
  const waxing = p < 180;
  const tx = Math.max(0.01, r * Math.abs(1 - 2 * k));
  const outer = waxing ? 1 : 0;
  const term = waxing ? (k > 0.5 ? 1 : 0) : k > 0.5 ? 0 : 1;
  return `M${cx},${cy - r}A${r},${r} 0 0 ${outer} ${cx},${cy + r}A${tx},${r} 0 0 ${term} ${cx},${cy - r}Z`;
}
