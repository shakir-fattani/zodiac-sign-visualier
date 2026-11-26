import { describe, expect, it } from 'vitest';
import { angleDiff } from '../../src/astro/angles';
import { computeNatalChart, type BirthInput } from '../../src/astro/chart';
import { meanNodeLongitude, trueNodeLongitude } from '../../src/astro/nodes';
import { tropicalLongitude, type PlanetId } from '../../src/astro/planets';

/**
 * Reference values generated offline with the Swiss Ephemeris (pyswisseph 2.10.03, Moshier ephemeris,
 * `calc_ut`, `houses(..., 'P')`, `get_ayanamsa_ut` with SIDM_LAHIRI). Swiss Ephemeris is used only as an external
 * oracle; it is not a dependency of the app or of these tests.
 */
interface Reference {
  name: string;
  input: BirthInput;
  expectedOffsetMinutes: number;
  utcIso: string;
  planets: Record<PlanetId, number>;
  meanNode: number;
  trueNode: number;
  ayanamsa: number;
  ascendant: number;
  midheaven: number;
  placidus: number[] | null;
}

const PLANET_TOL = 0.1;
const ANGLE_TOL = 0.1;

const REFERENCES: Reference[] = [
  {
    name: 'C — southern hemisphere: 1985-03-15 08:30 Sydney (AEST, UTC+10; DST ended 1985-03-03)',
    input: { date: { year: 1985, month: 3, day: 15 }, time: { hour: 8, minute: 30 }, latitude: -33.8688, longitude: 151.2093, zone: 'Australia/Sydney' },
    expectedOffsetMinutes: 600,
    utcIso: '1985-03-14T22:30:00.000Z',
    planets: { Sun: 354.289, Moon: 279.161, Mercury: 12.362, Venus: 22.268, Mars: 29.8, Jupiter: 307.813, Saturn: 238.08, Uranus: 257.958, Neptune: 273.492, Pluto: 214.365 },
    meanNode: 51.286,
    trueNode: 49.959,
    ayanamsa: 23.6504,
    ascendant: 26.212,
    midheaven: 299.047,
    placidus: [26.212, 54.671, 85.93, 119.047, 151.648, 181.085, 206.212, 234.671, 265.93, 299.047, 331.648, 1.085],
  },
  {
    name: 'D — high latitude: 1990-06-21 14:00 Tromsø (CEST, UTC+2), Placidus undefined',
    input: { date: { year: 1990, month: 6, day: 21 }, time: { hour: 14, minute: 0 }, latitude: 69.6492, longitude: 18.9553, zone: 'Europe/Oslo' },
    expectedOffsetMinutes: 120,
    utcIso: '1990-06-21T12:00:00.000Z',
    planets: { Sun: 89.859, Moon: 71.766, Mercury: 76.782, Venus: 55.85, Mars: 15.333, Jupiter: 107.199, Saturn: 293.663, Uranus: 277.928, Neptune: 283.564, Pluto: 225.288 },
    meanNode: 309.38,
    trueNode: 307.807,
    ayanamsa: 23.724,
    ascendant: 189.217,
    midheaven: 106.954,
    placidus: null,
  },
];

describe.each(REFERENCES)('$name', (ref) => {
  const chart = computeNatalChart(ref.input);
  const close = (a: number, b: number, tol: number): void => expect(Math.abs(angleDiff(a, b))).toBeLessThan(tol);

  it('resolves the historical UTC offset', () => {
    expect(chart.time.offsetMinutes).toBe(ref.expectedOffsetMinutes);
    expect(chart.time.utc.toISOString()).toBe(ref.utcIso);
  });

  it.each(Object.entries(ref.planets))('tropical %s matches', (id, lon) => {
    close(tropicalLongitude(id as PlanetId, chart.time.utc), lon, PLANET_TOL);
  });

  it('mean and true nodes match', () => {
    close(meanNodeLongitude(chart.time.utc), ref.meanNode, PLANET_TOL);
    close(trueNodeLongitude(chart.time.utc), ref.trueNode, PLANET_TOL);
  });

  it('ayanamsa matches within 0.01°', () => {
    expect(Math.abs(chart.vedic.ayanamsa - ref.ayanamsa)).toBeLessThan(0.01);
  });

  it('ascendant and MC match', () => {
    close(chart.western.ascendant.longitude, ref.ascendant, ANGLE_TOL);
    close(chart.western.midheaven.longitude, ref.midheaven, ANGLE_TOL);
  });

  it('house system / fallback behaves', () => {
    if (ref.placidus) {
      expect(chart.western.houseSystem).toBe('placidus');
      expect(chart.western.fellBackToWholeSign).toBe(false);
      chart.western.cusps.forEach((c, i) => close(c, ref.placidus?.[i] ?? NaN, ANGLE_TOL));
    } else {
      expect(chart.western.houseSystem).toBe('whole-sign');
      expect(chart.western.fellBackToWholeSign).toBe(true);
      expect(chart.western.cusps[0]).toBe(180); // Libra rising → whole-sign house 1 at 0° Libra
    }
  });

  it('sidereal positions = tropical − ayanamsa', () => {
    chart.vedic.planets
      .filter((p) => p.id !== 'Rahu' && p.id !== 'Ketu')
      .forEach((p) => close(p.longitude, (ref.planets[p.id as PlanetId] ?? NaN) - ref.ayanamsa, PLANET_TOL));
  });
});
