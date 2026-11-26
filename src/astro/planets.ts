import { Body, Ecliptic, GeoMoon, GeoVector, SunPosition } from 'astronomy-engine';
import { angleDiff, norm360 } from './angles';

/** Bodies whose positions the app computes from the ephemeris. */
export const PLANETS = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
] as const;

/** A planet (luminaries included) computed from the ephemeris. */
export type PlanetId = (typeof PLANETS)[number];

/** The seven classical planets used in Vedic astrology. */
export const CLASSICAL_PLANETS: readonly PlanetId[] = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

const BODY_OF: Record<PlanetId, Body> = {
  Sun: Body.Sun,
  Moon: Body.Moon,
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
  Uranus: Body.Uranus,
  Neptune: Body.Neptune,
  Pluto: Body.Pluto,
};

const SPEED_HALF_STEP_MS = 43_200_000; // ±12 h

/**
 * Apparent geocentric tropical ecliptic longitude (true ecliptic and equinox of date), in degrees.
 * Includes light-time and aberration for the planets.
 */
export function tropicalLongitude(planet: PlanetId, date: Date): number {
  if (planet === 'Sun') return norm360(SunPosition(date).elon);
  if (planet === 'Moon') return norm360(Ecliptic(GeoMoon(date)).elon);
  return norm360(Ecliptic(GeoVector(BODY_OF[planet], date, true)).elon);
}

/** Daily motion in ecliptic longitude (degrees/day, negative when retrograde), by central difference. */
export function longitudeSpeed(planet: PlanetId, date: Date): number {
  const before = tropicalLongitude(planet, new Date(date.getTime() - SPEED_HALF_STEP_MS));
  const after = tropicalLongitude(planet, new Date(date.getTime() + SPEED_HALF_STEP_MS));
  return angleDiff(before, after);
}

/** A planet's tropical longitude and motion at an instant. */
export interface PlanetState {
  id: PlanetId;
  /** Tropical longitude, degrees. */
  longitude: number;
  /** Degrees per day. */
  speed: number;
  /** True when the apparent motion is backwards. */
  retrograde: boolean;
}

/** Computes tropical longitude and speed for each requested planet. */
export function planetStates(date: Date, planets: readonly PlanetId[] = PLANETS): PlanetState[] {
  return planets.map((id) => {
    const speed = longitudeSpeed(id, date);
    return { id, longitude: tropicalLongitude(id, date), speed, retrograde: speed < 0 };
  });
}
