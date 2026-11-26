import { describe, expect, it } from 'vitest';
import { computeNatalChart, vedicBody, vedicChartAt } from '../../src/astro/chart';
import { ageAt, laneResolvable, momentChart, signLanes, transitsOverNatal } from '../../src/astro/moment';
import { findIngresses } from '../../src/astro/transits';
import { FIXTURE_A } from './fixtures';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

describe('ageAt', () => {
  it('counts calendar years, months and days in the birth zone', () => {
    const birth = new Date('1998-10-05T11:00:00Z'); // 16:00 PKT
    const age = ageAt(birth, new Date('2026-11-26T11:00:00Z'), 'Asia/Karachi');
    expect(age).toMatchObject({ years: 28, months: 1, days: 21 });
    expect(age.totalDays).toBe(10279);
  });

  it('is zero at the birth instant', () => {
    const birth = new Date('2000-01-01T00:00:00Z');
    expect(ageAt(birth, birth, 'UTC')).toMatchObject({ years: 0, months: 0, days: 0, totalDays: 0 });
  });

  it('treats 28 Feb as the birthday of a 29 Feb birth in common years', () => {
    const birth = new Date('2000-02-29T12:00:00Z');
    expect(ageAt(birth, new Date('2001-02-28T12:00:00Z'), 'UTC')).toMatchObject({ years: 1, months: 0, days: 0 });
    expect(ageAt(birth, new Date('2004-02-29T12:00:00Z'), 'UTC')).toMatchObject({ years: 4, months: 0, days: 0 });
  });

  it('handles births on the 31st across short months', () => {
    const birth = new Date('2020-01-31T12:00:00Z');
    expect(ageAt(birth, new Date('2020-02-29T12:00:00Z'), 'UTC')).toMatchObject({ years: 0, months: 1, days: 0 });
    expect(ageAt(birth, new Date('2020-03-31T12:00:00Z'), 'UTC')).toMatchObject({ years: 0, months: 2, days: 0 });
  });

  it('does not count a day until the full 24 h have passed', () => {
    const birth = new Date('2020-01-01T18:00:00Z');
    expect(ageAt(birth, new Date('2020-01-02T17:59:00Z'), 'UTC')).toMatchObject({ days: 0, totalDays: 0 });
    expect(ageAt(birth, new Date('2020-01-02T18:00:00Z'), 'UTC')).toMatchObject({ days: 1, totalDays: 1 });
  });

  it('rejects moments before birth', () => {
    expect(() => ageAt(new Date('2000-01-02Z'), new Date('2000-01-01Z'), 'UTC')).toThrow(RangeError);
  });
});

describe('transitsOverNatal', () => {
  const natal = computeNatalChart(FIXTURE_A);
  const moment = new Date('2027-01-01T00:00:00Z');
  const tr = transitsOverNatal(moment, natal);

  it('matches a Vedic chart cast for the moment', () => {
    const direct = vedicChartAt(moment, FIXTURE_A.latitude, FIXTURE_A.longitude);
    tr.vedic.forEach((t) => expect(t.longitude).toBeCloseTo(vedicBody(direct, t.id).longitude, 6));
  });

  it('counts Vedic houses from both the natal Lagna and the natal Moon', () => {
    const saturn = tr.vedic.find((t) => t.id === 'Saturn');
    expect(saturn?.sign).toBe('Pisces');
    expect(saturn?.houseFromMoon).toBe(1); // natal Moon in Pisces
    expect(saturn?.houseFromLagna).toBe(2); // natal Lagna in Aquarius
  });

  it('places Western transits in natal houses and includes all ten planets', () => {
    expect(tr.western.map((t) => t.id)).toEqual(['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']);
    tr.western.forEach((t) => expect(t.natalHouse).toBeGreaterThanOrEqual(1));
  });

  it('can skip speeds for fast scrubbing', () => {
    const fast = transitsOverNatal(moment, natal, { includeSpeed: false });
    fast.vedic.forEach((t) => expect(t.retrograde).toBeNull());
    expect(fast.vedic.find((t) => t.id === 'Sun')?.longitude).toBeCloseTo(tr.vedic.find((t) => t.id === 'Sun')?.longitude ?? NaN, 9);
  });
});

it('momentChart casts a full chart at the birth place', () => {
  const chart = momentChart(new Date('1998-10-05T11:00:00Z'), FIXTURE_A.latitude, FIXTURE_A.longitude);
  expect(chart.vedic.lagna.sign).toBe('Aquarius');
  expect(chart.western.ascendant.sign).toBe('Aquarius');
});

describe('signLanes', () => {
  const start = new Date('2026-11-01T00:00:00Z');
  const end = new Date('2027-05-01T00:00:00Z');

  it('covers the range contiguously', () => {
    const lanes = signLanes('Sun', start, end, { samples: 120, system: 'sidereal' });
    expect(lanes[0]?.start.getTime()).toBe(start.getTime());
    expect(lanes[lanes.length - 1]?.end.getTime()).toBe(end.getTime());
    lanes.slice(1).forEach((seg, i) => expect(seg.start.getTime()).toBe(lanes[i]?.end.getTime()));
  });

  it('puts refined edges within 1 h of findIngresses', () => {
    for (const body of ['Sun', 'Mars', 'Rahu'] as const) {
      const lanes = signLanes(body, start, end, { samples: 180, system: 'sidereal', refine: true });
      const ingresses = findIngresses(body, start, end);
      expect(lanes.length - 1).toBe(ingresses.length);
      ingresses.forEach((ing, i) => {
        expect(Math.abs((lanes[i + 1]?.start.getTime() ?? 0) - ing.at.getTime())).toBeLessThanOrEqual(HOUR_MS);
        expect(lanes[i + 1]?.sign).toBe(ing.to);
      });
    }
  });

  it('uses tropical signs for the Western system', () => {
    const [first] = signLanes('Sun', new Date('2026-10-01Z'), new Date('2026-10-02Z'), { samples: 4, system: 'tropical' });
    expect(first?.sign).toBe('Libra');
  });

  it('rejects invalid ranges and sample counts', () => {
    expect(() => signLanes('Sun', end, start, { samples: 10, system: 'tropical' })).toThrow(RangeError);
    expect(() => signLanes('Sun', start, end, { samples: 0, system: 'tropical' })).toThrow(RangeError);
  });
});

it('laneResolvable hides fast bodies at coarse sampling', () => {
  expect(laneResolvable('Moon', DAY_MS)).toBe(true);
  expect(laneResolvable('Moon', 3 * DAY_MS)).toBe(false);
  expect(laneResolvable('Saturn', 120 * DAY_MS)).toBe(true);
});
