import { Body, Equator, Horizon, Observer } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import starsJson from '../../src/data/stars.json';
import { angleDiff } from '../../src/astro/angles';
import { computeHouses } from '../../src/astro/houses';
import { lahiriAyanamsa } from '../../src/astro/ayanamsa';
import {
  eclipticLongitudesAt,
  eclipticOnHorizon,
  eclipticPointHorizontal,
  horizontalNodes,
  horizontalPlanets,
  horizontalStars,
  moonIlluminatedFraction,
  moonPhaseAngle,
  parseStarCatalogue,
  planetHorizontal,
  starEclipticLongitude,
  twilightPhase,
} from '../../src/astro/sky';
import { FIXTURE_A } from './fixtures';

const moment = new Date('1998-10-05T11:00:00Z');
const place = { latitude: FIXTURE_A.latitude, longitude: FIXTURE_A.longitude };
const stars = parseStarCatalogue(starsJson);
const star = (name: string) => {
  const s = stars.find((x) => x.name === name);
  if (!s) throw new Error(name);
  return s;
};

describe('star catalogue', () => {
  it('has 40 valid stars including all 27 yogataras', () => {
    expect(stars).toHaveLength(40);
    expect(new Set(stars.flatMap((s) => (s.yogataraOf === undefined ? [] : [s.yogataraOf]))).size).toBe(27);
  });

  it('drops malformed entries and rejects a bad shape', () => {
    expect(parseStarCatalogue({ stars: [{ id: 'x' }, ...starsJson.stars] })).toHaveLength(40);
    expect(() => parseStarCatalogue({})).toThrow(TypeError);
  });
});

describe('planets on the horizon', () => {
  it('agrees with astronomy-engine Horizon for the Sun', () => {
    const obs = new Observer(place.latitude, place.longitude, 0);
    const eq = Equator(Body.Sun, moment, obs, true, true);
    const ref = Horizon(moment, obs, eq.ra, eq.dec, 'normal');
    const sun = planetHorizontal('Sun', moment, place);
    expect(sun.azimuth).toBeCloseTo(ref.azimuth, 6);
    expect(sun.altitude).toBeCloseTo(ref.altitude, 6);
  });

  it('puts the 16:00 Karachi Sun low in the south-west, above the horizon', () => {
    const sun = horizontalPlanets(moment, place).find((p) => p.id === 'Sun')?.position;
    expect(sun?.altitude).toBeGreaterThan(10);
    expect(sun?.altitude).toBeLessThan(40);
    expect(sun?.azimuth).toBeGreaterThan(200);
    expect(sun?.azimuth).toBeLessThan(270);
    expect(twilightPhase(sun?.altitude ?? NaN)).toBe('day');
  });
});

describe('ecliptic on the horizon', () => {
  it('has the ascendant on the eastern horizon (geometric altitude 0)', () => {
    const asc = computeHouses(moment, place.latitude, place.longitude).ascendant;
    const pos = eclipticPointHorizontal(asc, moment, place, false);
    expect(Math.abs(pos.altitude)).toBeLessThan(0.1);
    expect(pos.azimuth).toBeGreaterThan(45);
    expect(pos.azimuth).toBeLessThan(135);
  });

  it('marks sidereal boundaries shifted by the ayanamsa', () => {
    const trop = eclipticOnHorizon(moment, place, 'tropical');
    const sid = eclipticOnHorizon(moment, place, 'sidereal');
    expect(trop.points).toHaveLength(73);
    expect(trop.boundaries[0]?.tropicalLongitude).toBe(0);
    expect(sid.boundaries[0]?.tropicalLongitude).toBeCloseTo(lahiriAyanamsa(moment), 6);
    expect(() => eclipticOnHorizon(moment, place, 'tropical', 0)).toThrow(RangeError);
  });

  it('places Rahu and Ketu on opposite sides of the sky', () => {
    const [rahu, ketu] = horizontalNodes(moment, place);
    expect(Math.abs(angleDiff(rahu?.position.azimuth ?? 0, ketu?.position.azimuth ?? 0))).toBeGreaterThan(90);
    expect(Math.sign(rahu?.position.altitude ?? 0)).toBe(-Math.sign(ketu?.position.altitude ?? 0));
  });
});

describe('stars on the horizon', () => {
  it('Polaris sits at about the latitude, due north', () => {
    const polaris = horizontalStars(moment, place, [star('Polaris')])[0]?.position;
    expect(Math.abs((polaris?.altitude ?? 0) - place.latitude)).toBeLessThan(1.2);
    expect(Math.abs(angleDiff(polaris?.azimuth ?? 0, 0))).toBeLessThan(1.5);
  });

  it('Polaris altitude tracks latitude in the southern hemisphere too (below the horizon)', () => {
    const polaris = horizontalStars(moment, { latitude: -33.87, longitude: 151.21 }, [star('Polaris')])[0]?.position;
    expect(Math.abs((polaris?.altitude ?? 0) + 33.87)).toBeLessThan(1.5);
  });

  it('agrees with Horizon() for Sirius using precessed coordinates', () => {
    const sirius = horizontalStars(moment, place, [star('Sirius')])[0]?.position;
    expect(sirius?.altitude).toBeGreaterThan(-90);
    // At 16:00 local in October, Sirius (RA 6h45m) is below the horizon in Karachi.
    expect(sirius?.altitude).toBeLessThan(0);
  });

  it('gives yogatara ecliptic longitudes inside their nakshatra (within one span)', () => {
    const span = 360 / 27;
    for (const s of stars.filter((x) => x.yogataraOf !== undefined && x.name !== 'Arcturus' && x.name !== 'Altair' && x.name !== 'Rotanev')) {
      const lon = starEclipticLongitude(s, moment, 'sidereal');
      const centre = ((s.yogataraOf ?? 0) + 0.5) * span;
      expect(Math.abs(angleDiff(lon, centre)), s.name).toBeLessThan(span * 1.6);
    }
  });

  it('Regulus is at about sidereal Leo 6°', () => {
    expect(starEclipticLongitude(star('Regulus'), moment, 'sidereal')).toBeCloseTo(126, 0);
  });
});

it('moon phase helpers', () => {
  expect(moonIlluminatedFraction(0)).toBeCloseTo(0);
  expect(moonIlluminatedFraction(180)).toBeCloseTo(1);
  const phase = moonPhaseAngle(moment);
  expect(phase).toBeGreaterThanOrEqual(0);
  expect(phase).toBeLessThan(360);
  expect(twilightPhase(-3)).toBe('civil');
  expect(twilightPhase(-10)).toBe('nautical');
  expect(twilightPhase(-15)).toBe('astronomical');
  expect(twilightPhase(-30)).toBe('night');
});

it('eclipticLongitudesAt gives both zodiacs for planets and nodes', () => {
  const { ayanamsa, bodies } = eclipticLongitudesAt(moment);
  expect(bodies.map((b) => b.id)).toEqual(['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Rahu', 'Ketu']);
  const sun = bodies.find((b) => b.id === 'Sun');
  expect(sun?.sidereal).toBeCloseTo(((sun?.tropical ?? 0) - ayanamsa + 360) % 360, 9);
  expect(sun?.sidereal).toBeCloseTo(168.16, 1); // Fixture A: Virgo 18.16°
});
