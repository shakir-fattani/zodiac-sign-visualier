import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';
import { ageAt, laneLongitude } from '../../src/astro/moment';
import { signIndex } from '../../src/astro/angles';
import { birthdayAt, ingressesInto, nextBirthday, nextIngress, sameTimeNextYear, signReturns } from '../../src/astro/milestones';

const zone = 'Asia/Karachi';
const birthMs = Date.parse('1998-10-05T11:00:00Z'); // 16:00 PKT
const nowMs = Date.parse('2026-11-26T20:33:00Z'); // 27 Nov 2026 01:33 PKT
const HOUR_MS = 3_600_000;
const pkt = (ms: number) => DateTime.fromMillis(ms, { zone }).toFormat('yyyy-MM-dd HH:mm');

describe('age milestones land exactly on the birth wall-clock time (hackathon judging fix)', () => {
  it.each([30, 40, 50])('age %i reads exactly N years, 0 months, 0 days', (age) => {
    const ms = birthdayAt(birthMs, zone, age);
    expect(pkt(ms)).toBe(`${1998 + age}-10-05 16:00`);
    expect(ageAt(new Date(birthMs), new Date(ms), zone)).toMatchObject({ years: age, months: 0, days: 0 });
  });

  it('next birthday is 5 Oct 2027 16:00 PKT, age 29', () => {
    const next = nextBirthday(birthMs, zone, nowMs);
    expect(pkt(next.ms)).toBe('2027-10-05 16:00');
    expect(next.age).toBe(29);
  });

  it('next birthday on the birthday itself, after the birth time, is next year', () => {
    expect(nextBirthday(birthMs, zone, Date.parse('2026-10-05T12:00:00Z')).age).toBe(29);
  });

  it('this time next year keeps the local clock time', () => {
    expect(pkt(sameTimeNextYear(nowMs, zone))).toBe('2027-11-27 01:33');
  });

  it('rejects bad ages', () => {
    expect(() => birthdayAt(birthMs, zone, -1)).toThrow(RangeError);
  });
});

describe('ingresses', () => {
  it('Jupiter next enters sidereal Pisces on 27/28 Mar 2034 (the judged reference), within an hour of the true crossing', () => {
    const t = nextIngress('Jupiter', 11, nowMs, nowMs + 20 * 365.25 * 86_400_000, { system: 'sidereal' });
    expect(t).not.toBeNull();
    expect(pkt(t ?? 0).slice(0, 10)).toMatch(/^2034-03-2[78]$/);
    const before = signIndex(laneLongitude('Jupiter', new Date((t ?? 0) - HOUR_MS), 'sidereal'));
    const after = signIndex(laneLongitude('Jupiter', new Date((t ?? 0) + HOUR_MS), 'sidereal'));
    expect(before).not.toBe(11);
    expect(after).toBe(11);
  });

  it('Jupiter next enters tropical Libra on 24 Aug 2028', () => {
    const t = nextIngress('Jupiter', 6, nowMs, nowMs + 15 * 365.25 * 86_400_000, { system: 'tropical' });
    expect(pkt(t ?? 0).slice(0, 10)).toBe('2028-08-24');
  });

  it('returns null when nothing happens in range', () => {
    expect(nextIngress('Pluto', 0, nowMs, nowMs + 365 * 86_400_000, { system: 'tropical' })).toBeNull();
    expect(ingressesInto('Sun', 0, nowMs, nowMs, { system: 'tropical' })).toEqual([]);
  });
});

it('Jupiter sign returns to natal sidereal Aquarius ≈ every 12 years (2009, 2021, 2033), merging retrograde re-entries', () => {
  const returns = signReturns('Jupiter', 10, birthMs, Date.parse('2040-01-01T00:00:00Z'), { system: 'sidereal' });
  expect(returns.map((t) => new Date(t).getUTCFullYear())).toEqual([2009, 2021, 2033]);
});

describe('firstOfCycles', () => {
  it('keeps the first instant of each cycle', async () => {
    const { firstOfCycles } = await import('../../src/astro/milestones');
    expect(firstOfCycles([0, 5, 100, 104, 300], 50)).toEqual([0, 100, 300]);
    expect(firstOfCycles([], 50)).toEqual([]);
  });
});
