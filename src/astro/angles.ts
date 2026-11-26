/** Zodiac sign names in order, starting at 0° (Aries). */
export const SIGNS = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

/** A zodiac sign name. */
export type SignName = (typeof SIGNS)[number];

/** Degrees per zodiac sign. */
export const SIGN_SPAN_DEG = 30;

const DEG_PER_RAD = 180 / Math.PI;

/** Converts degrees to radians. */
export function toRad(deg: number): number {
  return deg / DEG_PER_RAD;
}

/** Converts radians to degrees. */
export function toDeg(rad: number): number {
  return rad * DEG_PER_RAD;
}

/** Normalises an angle in degrees to the range [0, 360). */
export function norm360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/** Signed shortest difference `b - a` in degrees, in the range (-180, 180]. */
export function angleDiff(a: number, b: number): number {
  const d = norm360(b - a);
  return d > 180 ? d - 360 : d;
}

/** Zero-based sign index (0 = Aries … 11 = Pisces) of an ecliptic longitude. */
export function signIndex(longitude: number): number {
  return Math.floor(norm360(longitude) / SIGN_SPAN_DEG) % 12;
}

/** Degree within its sign (0 ≤ d < 30) of an ecliptic longitude. */
export function degreeInSign(longitude: number): number {
  return norm360(longitude) % SIGN_SPAN_DEG;
}

/** Sign name of an ecliptic longitude. */
export function signName(longitude: number): SignName {
  return SIGNS[signIndex(longitude)] as SignName;
}

/** Sign name for a zero-based sign index (wraps around). */
export function signNameOf(index: number): SignName {
  return SIGNS[((index % 12) + 12) % 12] as SignName;
}

/** A longitude described by sign and degree. */
export interface SignPosition {
  /** Ecliptic longitude in degrees [0, 360). */
  longitude: number;
  /** Zero-based sign index. */
  signIndex: number;
  /** Sign name. */
  sign: SignName;
  /** Degree within the sign. */
  degree: number;
}

/** Describes an ecliptic longitude by sign and degree. */
export function toSignPosition(longitude: number): SignPosition {
  const lon = norm360(longitude);
  return { longitude: lon, signIndex: signIndex(lon), sign: signName(lon), degree: degreeInSign(lon) };
}

/** Whole-sign house number (1–12) of `signIdx` counted from `fromSignIdx` (which is house 1). */
export function houseFromSign(signIdx: number, fromSignIdx: number): number {
  return (((signIdx - fromSignIdx) % 12) + 12) % 12 + 1;
}

/**
 * Bisects a time interval [t0, t1] (ms since epoch) where `predicate(t0)` is false and `predicate(t1)` is true,
 * returning the earliest time (within `toleranceMs`) at which the predicate becomes true.
 */
export function bisectTime(t0: number, t1: number, predicate: (t: number) => boolean, toleranceMs: number): number {
  let lo = t0;
  let hi = t1;
  while (hi - lo > toleranceMs) {
    const mid = (lo + hi) / 2;
    if (predicate(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}
