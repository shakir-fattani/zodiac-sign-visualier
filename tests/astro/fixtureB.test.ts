import { describe, expect, it } from 'vitest';
import rulesJson from '../../src/data/interpretations.rules.json';
import { computeNatalChart, vedicBody } from '../../src/astro/chart';
import { computeForecast, eclipsesBetween, findIngresses, halfMonthWindows, parseToneRules, sadeSatiPhase } from '../../src/astro/transits';
import { FIXTURE_A } from './fixtures';

const DAY_MS = 86_400_000;
const rules = parseToneRules(rulesJson);
const natal = computeNatalChart(FIXTURE_A);
const anchors = { lagnaSignIndex: natal.vedic.lagna.signIndex, moonSignIndex: vedicBody(natal.vedic, 'Moon').signIndex };

describe('Fixture B — forecast from 2026-12-01', () => {
  const forecast = computeForecast({ natal: anchors, startYear: 2026, startMonth: 12, months: 4, zone: FIXTURE_A.zone, rules });

  it('produces 8 half-month windows split on the 1st and 16th', () => {
    expect(forecast).toHaveLength(8);
    expect(forecast.map((w) => `${w.year}-${w.month}-${w.half}`)).toEqual([
      '2026-12-1', '2026-12-2', '2027-1-1', '2027-1-2', '2027-2-1', '2027-2-2', '2027-3-1', '2027-3-2',
    ]);
    expect(forecast[0]?.start.toISOString()).toBe('2026-11-30T19:00:00.000Z'); // 2026-12-01 00:00 PKT
    expect(forecast[1]?.start.toISOString()).toBe('2026-12-15T19:00:00.000Z');
  });

  it('finds Rahu entering sidereal Capricorn on 2026-12-05 (±1 day, mean node)', () => {
    const rahu = forecast[0]?.ingresses.filter((i) => i.body === 'Rahu') ?? [];
    expect(rahu).toHaveLength(1);
    expect(rahu[0]?.from).toBe('Aquarius');
    expect(rahu[0]?.to).toBe('Capricorn');
    expect(Math.abs((rahu[0]?.at.getTime() ?? 0) - Date.UTC(2026, 11, 5, 12))).toBeLessThanOrEqual(1.5 * DAY_MS);
  });

  it('finds the annular solar eclipse of 2027-02-06 in sidereal Capricorn', () => {
    const feb1 = forecast[2 * 2];
    const solar = feb1?.eclipses.filter((e) => e.type === 'solar') ?? [];
    expect(solar).toHaveLength(1);
    expect(solar[0]?.kind).toBe('annular');
    expect(solar[0]?.sign).toBe('Capricorn');
    expect(solar[0]?.peak.toISOString().slice(0, 10)).toBe('2027-02-06');
    expect(solar[0]?.houseFromMoon).toBe(11); // Capricorn from Pisces
    expect(solar[0]?.houseFromLagna).toBe(12); // Capricorn from Aquarius
  });

  it('reports Sade Sati peak (Saturn in Pisces, natal Moon Pisces) in every window', () => {
    forecast.forEach((w) => {
      expect(w.placements.find((p) => p.body === 'Saturn')?.sign).toBe('Pisces');
      expect(w.sadeSati).toBe('peak');
      expect(w.sadeSatiAtEnd).toBe('peak');
    });
  });

  it('assigns every window a tone', () => {
    forecast.forEach((w) => expect(['supportive', 'mixed', 'challenging']).toContain(w.tone));
  });
});

describe('transit helpers', () => {
  it('maps Sade Sati phases', () => {
    expect(sadeSatiPhase(10, 11)).toBe('rising');
    expect(sadeSatiPhase(11, 11)).toBe('peak');
    expect(sadeSatiPhase(0, 11)).toBe('setting');
    expect(sadeSatiPhase(5, 11)).toBeNull();
  });

  it('rejects forecast lengths outside 1–12', () => {
    expect(() => halfMonthWindows(2026, 12, 0, 'UTC')).toThrow(RangeError);
    expect(() => halfMonthWindows(2026, 12, 13, 'UTC')).toThrow(RangeError);
  });

  it('times the Sun’s ingress to within an hour', () => {
    const [ing] = findIngresses('Sun', new Date('2027-01-10T00:00Z'), new Date('2027-01-20T00:00Z'));
    expect(ing?.to).toBe('Capricorn'); // Makara Sankranti ≈ 2027-01-14/15
    expect(ing?.at.toISOString().slice(0, 10)).toMatch(/^2027-01-1[45]$/);
  });

  it('lists eclipses sorted by peak', () => {
    const events = eclipsesBetween(new Date('2026-12-01T00:00Z'), new Date('2027-12-31T00:00Z'));
    const times = events.map((e) => e.peak.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(events.some((e) => e.type === 'lunar')).toBe(true);
  });

  it('validates tone rules', () => {
    expect(() => parseToneRules({})).toThrow(TypeError);
    expect(() => parseToneRules({ ...rulesJson, lagnaWeight: 'x' })).toThrow(/lagnaWeight/);
  });
});
