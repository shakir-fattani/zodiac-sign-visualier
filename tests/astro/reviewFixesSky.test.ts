import { EquatorFromVector, Horizon, Observer, RotateVector, Rotation_EQJ_EQD, Spherical, VectorFromSphere, MakeTime } from 'astronomy-engine';
import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';
import starsJson from '../../src/data/stars.json';
import { ageAt, laneResolvable, signLanes } from '../../src/astro/moment';
import { horizontalStars, parseStarCatalogue, planetHorizontal, sunGeometricAltitude, twilightPhase } from '../../src/astro/sky';

const NY = 'America/New_York';
const ny = (iso: string) => DateTime.fromISO(iso, { zone: NY }).toJSDate();
const DAY_MS = 86_400_000;

describe('ageAt across DST (Gemini review #5)', () => {
  it('counts a 23-hour spring-forward day as one day', () => {
    expect(ageAt(ny('2026-03-08T01:00'), ny('2026-03-09T01:00'), NY)).toMatchObject({ days: 1, totalDays: 1 });
  });

  it('does not count a day before the wall clock reaches the birth time', () => {
    expect(ageAt(ny('2026-11-01T00:30'), ny('2026-11-02T00:00'), NY)).toMatchObject({ days: 0, totalDays: 0 });
  });
});

describe('sign lanes (Gemini review #6)', () => {
  it('treats Mercury as unresolvable at 15-day sampling', () => {
    expect(laneResolvable('Mercury', 15 * DAY_MS)).toBe(false);
    expect(laneResolvable('Mercury', 5 * DAY_MS)).toBe(true);
  });

  it('never emits a zero-length final segment with fine refinement', () => {
    const end = Date.parse('2026-10-23T09:38:24Z') + 20_000;
    const lanes = signLanes('Sun', new Date(end - 3_600_000), new Date(end), { samples: 60, system: 'tropical', refine: true });
    lanes.forEach((seg) => expect(seg.end.getTime()).toBeGreaterThan(seg.start.getTime()));
  });
});

describe('twilight uses geometric altitude (Gemini review #7)', () => {
  const place = { latitude: 24.8607, longitude: 67.0011 };

  it('is below the refracted altitude near the horizon', () => {
    // A moment shortly after sunset in Karachi: refraction lifts the apparent Sun.
    const m = new Date('1998-10-05T13:20:00Z');
    expect(sunGeometricAltitude(m, place)).toBeLessThan(planetHorizontal('Sun', m, place).altitude);
  });

  it('classifies a geometric −1.45° Sun as civil twilight, not day', () => {
    expect(twilightPhase(-1.45)).toBe('civil');
  });
});

it('star horizon positions match Horizon() on precessed coordinates (Gemini review #10)', () => {
  const stars = parseStarCatalogue(starsJson);
  const sirius = stars.find((s) => s.name === 'Sirius');
  if (!sirius) throw new Error('Sirius missing');
  const m = new Date('1998-10-05T23:00:00Z');
  const place = { latitude: 24.8607, longitude: 67.0011 };
  const obs = new Observer(place.latitude, place.longitude, 0);
  const eqd = EquatorFromVector(RotateVector(Rotation_EQJ_EQD(m), VectorFromSphere(new Spherical(sirius.decDeg, sirius.raHours * 15, 1000), MakeTime(m))));
  const ref = Horizon(m, obs, eqd.ra, eqd.dec, 'normal');
  const got = horizontalStars(m, place, [sirius])[0]?.position;
  expect(got?.altitude).toBeCloseTo(ref.altitude, 3);
  expect(got?.azimuth).toBeCloseTo(ref.azimuth, 3);
});
