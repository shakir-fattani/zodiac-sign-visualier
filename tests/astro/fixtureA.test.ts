import { describe, expect, it } from 'vitest';
import { computeNatalChart, vedicBody, westernBody } from '../../src/astro/chart';
import { FIXTURE_A } from './fixtures';
import { zoneForLocation } from '../../src/astro/time';

const TOL = 0.5;

describe('Fixture A — 1998-10-05 16:00 Karachi', () => {
  const chart = computeNatalChart(FIXTURE_A);

  it('resolves Karachi to Asia/Karachi at UTC+5', () => {
    expect(zoneForLocation(FIXTURE_A.latitude, FIXTURE_A.longitude)).toBe('Asia/Karachi');
    expect(chart.time.offsetMinutes).toBe(300);
    expect(chart.time.utc.toISOString()).toBe('1998-10-05T11:00:00.000Z');
  });

  it('has Lahiri ayanamsa ≈ 23.85°', () => {
    expect(chart.vedic.ayanamsa).toBeCloseTo(23.85, 1);
  });

  it('Vedic Lagna is Aquarius ≈ 4.2°', () => {
    expect(chart.vedic.lagna.sign).toBe('Aquarius');
    expect(Math.abs(chart.vedic.lagna.degree - 4.2)).toBeLessThan(TOL);
  });

  const vedicCases = [
    ['Moon', 'Pisces', 12.7, null],
    ['Sun', 'Virgo', 18.2, null],
    ['Mercury', 'Virgo', 25.4, 'exalted'],
    ['Venus', 'Virgo', 11.8, 'debilitated'],
    ['Mars', 'Leo', 4.9, null],
    ['Jupiter', 'Aquarius', 26.8, null],
    ['Saturn', 'Aries', 7.7, 'debilitated'],
    ['Rahu', 'Leo', 5.2, null],
    ['Ketu', 'Aquarius', 5.2, null],
  ] as const;

  it.each(vedicCases)('Vedic %s in %s ≈ %f° (dignity %s)', (id, sign, degree, dignity) => {
    const p = vedicBody(chart.vedic, id);
    expect(p.sign).toBe(sign);
    expect(Math.abs(p.degree - degree)).toBeLessThan(TOL);
    expect(p.dignity).toBe(dignity);
  });

  it('Moon is in Uttara Bhadrapada', () => {
    expect(vedicBody(chart.vedic, 'Moon').nakshatra.name).toBe('Uttara Bhadrapada');
  });

  it('Western Sun Libra ≈ 12°, Moon Aries ≈ 6.5°, Ascendant Aquarius ≈ 28°', () => {
    const sun = westernBody(chart.western, 'Sun');
    const moon = westernBody(chart.western, 'Moon');
    expect(sun.sign).toBe('Libra');
    expect(Math.abs(sun.degree - 12)).toBeLessThan(TOL);
    expect(moon.sign).toBe('Aries');
    expect(Math.abs(moon.degree - 6.5)).toBeLessThan(TOL);
    expect(chart.western.ascendant.sign).toBe('Aquarius');
    expect(Math.abs(chart.western.ascendant.degree - 28)).toBeLessThan(TOL);
    expect(chart.western.houseSystem).toBe('placidus');
  });

  it('Placidus cusps match the Swiss Ephemeris reference within 0.1°', () => {
    // Generated offline with pyswisseph 2.10 (Moshier), houses(jd, lat, lon, 'P').
    const reference = [328.016, 7.441, 40.725, 67.705, 91.89, 117.135, 148.016, 187.441, 220.725, 247.705, 271.89, 297.135];
    chart.western.cusps.forEach((c, i) => expect(Math.abs(c - (reference[i] ?? NaN))).toBeLessThan(0.1));
  });
});
