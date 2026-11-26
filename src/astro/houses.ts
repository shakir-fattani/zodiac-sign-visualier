import { e_tilt, MakeTime } from 'astronomy-engine';
import { norm360, signIndex, toDeg, toRad } from './angles';
import { localSiderealDeg } from './time';

/** House systems the app can produce. */
export type HouseSystem = 'placidus' | 'whole-sign';

/** Result of a house computation. */
export interface Houses {
  /** Ascendant (tropical), degrees. */
  ascendant: number;
  /** Midheaven (tropical), degrees. */
  midheaven: number;
  /** RAMC (local sidereal time), degrees. */
  ramc: number;
  /** Twelve cusps, index 0 = house 1. */
  cusps: number[];
  /** System actually used. */
  system: HouseSystem;
  /** True when Placidus was requested but undefined at this latitude. */
  fellBackToWholeSign: boolean;
}

const PLACIDUS_ITERATIONS = 50;
const PLACIDUS_TOLERANCE_DEG = 1e-7;

/** True obliquity of the ecliptic in degrees at an instant. */
export function trueObliquity(date: Date): number {
  return e_tilt(MakeTime(date)).tobl;
}

/** Midheaven longitude from RAMC and obliquity (degrees). */
export function midheavenFrom(ramc: number, obliquity: number): number {
  const r = toRad(ramc);
  return norm360(toDeg(Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(toRad(obliquity)))));
}

/** Ascendant longitude from RAMC, geographic latitude and obliquity (degrees). */
export function ascendantFrom(ramc: number, latitude: number, obliquity: number): number {
  const r = toRad(ramc);
  const e = toRad(obliquity);
  const y = Math.cos(r);
  const x = -(Math.sin(r) * Math.cos(e) + Math.tan(toRad(latitude)) * Math.sin(e));
  return norm360(toDeg(Math.atan2(y, x)));
}

/** Ecliptic longitude of the point on the ecliptic with right ascension `ra` (degrees). */
function longitudeFromRA(ra: number, obliquity: number): number {
  const a = toRad(ra);
  return norm360(toDeg(Math.atan2(Math.sin(a), Math.cos(a) * Math.cos(toRad(obliquity)))));
}

/** Whether Placidus cusps exist at this latitude (|φ| < 90° − ε). */
export function placidusDefined(latitude: number, obliquity: number): boolean {
  return Math.abs(latitude) < 90 - obliquity;
}

/**
 * Solves one Placidus intermediate cusp by semi-arc iteration.
 * `above` = true for houses 11/12 (fraction of the diurnal semi-arc east of the MC);
 * false for houses 2/3 (fraction of the nocturnal semi-arc west of the IC).
 */
function placidusCusp(ramc: number, latitude: number, obliquity: number, fraction: number, above: boolean): number {
  const tanPhi = Math.tan(toRad(latitude));
  const sinEps = Math.sin(toRad(obliquity));
  let lon = longitudeFromRA(ramc + (above ? 90 * fraction : 180 - 90 * fraction), obliquity);
  for (let i = 0; i < PLACIDUS_ITERATIONS; i += 1) {
    const decl = Math.asin(sinEps * Math.sin(toRad(lon)));
    const ad = toDeg(Math.asin(Math.max(-1, Math.min(1, tanPhi * Math.tan(decl)))));
    const ra = above ? ramc + fraction * (90 + ad) : ramc + 180 - fraction * (90 - ad);
    const next = longitudeFromRA(ra, obliquity);
    const delta = Math.abs(norm360(next - lon + 180) - 180);
    lon = next;
    if (delta < PLACIDUS_TOLERANCE_DEG) break;
  }
  return lon;
}

/** Placidus cusps (index 0 = house 1), or `null` when undefined at this latitude. */
export function placidusCusps(ramc: number, latitude: number, obliquity: number): number[] | null {
  if (!placidusDefined(latitude, obliquity)) return null;
  const asc = ascendantFrom(ramc, latitude, obliquity);
  const mc = midheavenFrom(ramc, obliquity);
  const c11 = placidusCusp(ramc, latitude, obliquity, 1 / 3, true);
  const c12 = placidusCusp(ramc, latitude, obliquity, 2 / 3, true);
  const c2 = placidusCusp(ramc, latitude, obliquity, 2 / 3, false);
  const c3 = placidusCusp(ramc, latitude, obliquity, 1 / 3, false);
  const firstSix = [asc, c2, c3, norm360(mc + 180), norm360(c11 + 180), norm360(c12 + 180)];
  return [...firstSix, ...firstSix.map((c) => norm360(c + 180))];
}

/** Whole-sign cusps: house 1 starts at 0° of the ascendant's sign. */
export function wholeSignCusps(ascendant: number): number[] {
  const first = signIndex(ascendant) * 30;
  return Array.from({ length: 12 }, (_, i) => norm360(first + i * 30));
}

/** Computes ascendant, MC and house cusps, falling back to whole-sign where Placidus is undefined. */
export function computeHouses(date: Date, latitude: number, longitude: number, system: HouseSystem = 'placidus'): Houses {
  const eps = trueObliquity(date);
  const ramc = localSiderealDeg(date, longitude);
  const ascendant = ascendantFrom(ramc, latitude, eps);
  const midheaven = midheavenFrom(ramc, eps);
  const placidus = system === 'placidus' ? placidusCusps(ramc, latitude, eps) : null;
  return {
    ascendant,
    midheaven,
    ramc,
    cusps: placidus ?? wholeSignCusps(ascendant),
    system: placidus ? 'placidus' : 'whole-sign',
    fellBackToWholeSign: system === 'placidus' && placidus === null,
  };
}

/** House number (1–12) containing `longitude`, for cusps listed in zodiacal order starting at house 1. */
export function houseOf(longitude: number, cusps: readonly number[]): number {
  for (let i = 0; i < 12; i += 1) {
    const start = cusps[i] ?? 0;
    const end = cusps[(i + 1) % 12] ?? 0;
    const span = norm360(end - start);
    if (norm360(longitude - start) < span) return i + 1;
  }
  return 1;
}
