import { norm360, type SignName } from './angles';
import type { PlanetId } from './planets';

/** The 27 nakshatras in order from 0° sidereal Aries. */
export const NAKSHATRAS = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
] as const;

/** A nakshatra name. */
export type NakshatraName = (typeof NAKSHATRAS)[number];

/** Span of one nakshatra: 13°20′. */
export const NAKSHATRA_SPAN_DEG = 360 / 27;
/** Span of one pada: 3°20′. */
export const PADA_SPAN_DEG = NAKSHATRA_SPAN_DEG / 4;

/** Nakshatra placement of a sidereal longitude. */
export interface NakshatraPosition {
  /** Zero-based index (0 = Ashwini). */
  index: number;
  name: NakshatraName;
  /** Pada 1–4. */
  pada: number;
  /** Degrees travelled inside the nakshatra. */
  degreeIn: number;
}

/** Converts a tropical longitude to sidereal by subtracting the ayanamsa. */
export function toSidereal(tropical: number, ayanamsa: number): number {
  return norm360(tropical - ayanamsa);
}

/** Nakshatra and pada of a sidereal longitude. */
export function nakshatraOf(sidereal: number): NakshatraPosition {
  const lon = norm360(sidereal);
  const index = Math.floor(lon / NAKSHATRA_SPAN_DEG) % 27;
  const degreeIn = lon - index * NAKSHATRA_SPAN_DEG;
  const pada = Math.min(4, Math.floor(degreeIn / PADA_SPAN_DEG) + 1);
  return { index, name: NAKSHATRAS[index] as NakshatraName, pada, degreeIn };
}

/** Exaltation / debilitation state. */
export type Dignity = 'exalted' | 'debilitated' | null;

const EXALTATION: Partial<Record<PlanetId, [SignName, SignName]>> = {
  Sun: ['Aries', 'Libra'],
  Moon: ['Taurus', 'Scorpio'],
  Mars: ['Capricorn', 'Cancer'],
  Mercury: ['Virgo', 'Pisces'],
  Jupiter: ['Cancer', 'Capricorn'],
  Venus: ['Pisces', 'Virgo'],
  Saturn: ['Libra', 'Aries'],
};

/** Sign-based exaltation/debilitation for the seven classical planets (null for others or neutral signs). */
export function dignityOf(planet: PlanetId, sign: SignName): Dignity {
  const pair = EXALTATION[planet];
  if (!pair) return null;
  if (pair[0] === sign) return 'exalted';
  if (pair[1] === sign) return 'debilitated';
  return null;
}
