import { describe, expect, it } from 'vitest';
import { angleDiff, bisectTime, degreeInSign, houseFromSign, norm360, signIndex, signName } from '../../src/astro/angles';
import { lahiriAyanamsaJD } from '../../src/astro/ayanamsa';
import { computeNatalChart, validateBirthInput } from '../../src/astro/chart';
import { ascendantFrom, houseOf, midheavenFrom, placidusDefined, wholeSignCusps } from '../../src/astro/houses';
import { ketuFromRahu } from '../../src/astro/nodes';
import { greenwichSiderealDeg, JD_J2000, julianDayUT, resolveLocalTime, zoneForLocation } from '../../src/astro/time';
import { dignityOf, nakshatraOf, toSidereal } from '../../src/astro/vedic';
import { FIXTURE_A } from './fixtures';

describe('angles', () => {
  it('normalises and diffs', () => {
    expect(norm360(-30)).toBe(330);
    expect(norm360(720)).toBe(0);
    expect(angleDiff(350, 10)).toBe(20);
    expect(angleDiff(10, 350)).toBe(-20);
  });
  it('maps signs and houses', () => {
    expect(signIndex(359.9)).toBe(11);
    expect(signName(30)).toBe('Taurus');
    expect(degreeInSign(45.5)).toBeCloseTo(15.5);
    expect(houseFromSign(0, 11)).toBe(2);
    expect(houseFromSign(11, 11)).toBe(1);
  });
  it('bisects', () => {
    expect(bisectTime(0, 1000, (t) => t >= 333, 1)).toBeCloseTo(333, 0);
  });
});

describe('time', () => {
  it('JD of J2000 noon UT', () => {
    expect(julianDayUT(new Date('2000-01-01T12:00:00Z'))).toBe(JD_J2000);
  });
  it('GMST at J2000 ≈ 280.46°', () => {
    expect(greenwichSiderealDeg(new Date('2000-01-01T12:00:00Z'))).toBeCloseTo(280.46, 1);
  });
  it('uses historical offsets (Karachi 1998 = UTC+5, New York summer = UTC−4)', () => {
    expect(resolveLocalTime({ year: 1998, month: 10, day: 5, hour: 16, minute: 0 }, 'Asia/Karachi').offsetMinutes).toBe(300);
    expect(resolveLocalTime({ year: 1990, month: 7, day: 1, hour: 12, minute: 0 }, 'America/New_York').offsetMinutes).toBe(-240);
  });
  it('reports DST gaps and overlaps', () => {
    expect(resolveLocalTime({ year: 2021, month: 3, day: 14, hour: 2, minute: 30 }, 'America/New_York').resolution).toBe('dst-gap-shifted');
    const overlap = resolveLocalTime({ year: 2021, month: 11, day: 7, hour: 1, minute: 30 }, 'America/New_York');
    expect(overlap.resolution).toBe('dst-ambiguous-earlier');
    expect(overlap.offsetMinutes).toBe(-240);
  });
  it('rejects invalid zones and coordinates', () => {
    expect(() => resolveLocalTime({ year: 2000, month: 1, day: 1, hour: 0, minute: 0 }, 'Not/AZone')).toThrow(RangeError);
    expect(() => zoneForLocation(95, 0)).toThrow(RangeError);
  });
});

describe('ayanamsa', () => {
  it('Lahiri at J2000 ≈ 23.857°', () => {
    expect(lahiriAyanamsaJD(JD_J2000)).toBeCloseTo(23.857, 3);
  });
});

describe('houses', () => {
  it('ASC/MC at RAMC 0 on the equator', () => {
    expect(midheavenFrom(0, 23.44)).toBeCloseTo(0, 6);
    expect(ascendantFrom(0, 0, 23.44)).toBeCloseTo(90, 6);
  });
  it('Placidus limit', () => {
    expect(placidusDefined(66, 23.44)).toBe(true);
    expect(placidusDefined(67, 23.44)).toBe(false);
  });
  it('whole-sign cusps and houseOf across 0°', () => {
    const cusps = wholeSignCusps(335);
    expect(cusps[0]).toBe(330);
    expect(houseOf(5, cusps)).toBe(2);
    expect(houseOf(331, cusps)).toBe(1);
  });
});

describe('vedic', () => {
  it('nakshatra and pada', () => {
    expect(nakshatraOf(0)).toMatchObject({ name: 'Ashwini', pada: 1 });
    expect(nakshatraOf(359.99)).toMatchObject({ name: 'Revati', pada: 4 });
    expect(nakshatraOf(13.34)).toMatchObject({ name: 'Bharani', pada: 1 });
  });
  it('sidereal conversion wraps', () => {
    expect(toSidereal(10, 23.85)).toBeCloseTo(346.15);
    expect(ketuFromRahu(270)).toBe(90);
  });
  it('dignity table', () => {
    expect(dignityOf('Sun', 'Aries')).toBe('exalted');
    expect(dignityOf('Jupiter', 'Capricorn')).toBe('debilitated');
    expect(dignityOf('Uranus', 'Aries')).toBeNull();
  });
});

describe('chart input', () => {
  it('assumes 12:00 when the time is unknown', () => {
    const { time: _omit, ...noTime } = FIXTURE_A;
    const chart = computeNatalChart(noTime);
    expect(chart.timeUnknown).toBe(true);
    expect(chart.time.utc.toISOString()).toBe('1998-10-05T07:00:00.000Z');
  });
  it('validates input', () => {
    expect(() => validateBirthInput({ ...FIXTURE_A, latitude: 100 })).toThrow(RangeError);
    expect(() => validateBirthInput({ ...FIXTURE_A, time: { hour: 24, minute: 0 } })).toThrow(RangeError);
  });
  it('supports the true node toggle', () => {
    const chart = computeNatalChart({ ...FIXTURE_A, nodeType: 'true' });
    expect(chart.vedic.nodeType).toBe('true');
    expect(chart.vedic.planets.find((p) => p.id === 'Rahu')?.sign).toBe('Leo');
  });
});
