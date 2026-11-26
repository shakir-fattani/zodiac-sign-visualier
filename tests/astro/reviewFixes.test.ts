import { describe, expect, it } from 'vitest';
import rulesJson from '../../src/data/interpretations.rules.json';
import { signName } from '../../src/astro/angles';
import { computeNatalChart, vedicBody, type BirthInput } from '../../src/astro/chart';
import { computeHouses } from '../../src/astro/houses';
import { rahuSpeed } from '../../src/astro/nodes';
import { ascendantRangeTable, boundarySensitivity, lagnaChanges } from '../../src/astro/sensitivity';
import { computeForecast, parseToneRules, scoreWindow, type TransitPlacement } from '../../src/astro/transits';
import { FIXTURE_A } from './fixtures';

const rules = parseToneRules(rulesJson);
const DAY_MS = 86_400_000;

describe('range table across a DST gap (2021-03-14 America/New_York)', () => {
  const nyc: BirthInput = { date: { year: 2021, month: 3, day: 14 }, latitude: 40.7128, longitude: -74.006, zone: 'America/New_York' };
  const rows = ascendantRangeTable(nyc, { hour: 1, minute: 0 }, { hour: 4, minute: 0 });

  it('skips non-existent 02:xx wall times and keeps UTC strictly increasing', () => {
    expect(rows.some((r) => r.localTime.startsWith('02:'))).toBe(false);
    rows.slice(1).forEach((r, i) => expect(r.utc.getTime()).toBeGreaterThan(rows[i]?.utc.getTime() ?? Infinity));
  });

  it('reports each Lagna change once and in forward order', () => {
    const changes = lagnaChanges(nyc, rows);
    const keys = changes.map((c) => `${c.from}>${c.to}`);
    expect(new Set(keys).size).toBe(keys.length);
    changes.slice(1).forEach((c, i) => expect(c.at.getTime()).toBeGreaterThan(changes[i]?.at.getTime() ?? Infinity));
  });
});

it('range table includes an off-step end time', () => {
  const rows = ascendantRangeTable(FIXTURE_A, { hour: 10, minute: 0 }, { hour: 10, minute: 20 });
  expect(rows.map((r) => r.localTime)).toEqual(['10:00', '10:15', '10:20']);
});

describe('polar ascendant (Tromsø 1990-06-22 00:45 CEST, ASC Virgo ≈ 29.5° moving backwards)', () => {
  const tromso: BirthInput = { date: { year: 1990, month: 6, day: 22 }, time: { hour: 0, minute: 45 }, latitude: 69.6492, longitude: 18.9553, zone: 'Europe/Oslo' };
  const note = boundarySensitivity(tromso).find((n) => n.point === 'western-ascendant');

  it('labels `next` with the sign actually reached at `changeAt`', () => {
    expect(note).toBeDefined();
    expect(note?.current).toBe('Virgo');
    expect(note?.changeAt).not.toBeNull();
    const at = note?.changeAt ?? new Date(NaN);
    expect(note?.next).toBe(signName(computeHouses(at, tromso.latitude, tromso.longitude, 'whole-sign').ascendant));
    expect(note?.next).not.toBe('Virgo');
  });
});

describe('node direction', () => {
  it('mean node is always retrograde; true node is sometimes direct in 2026', () => {
    const days = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2026, 0, 1) + i * DAY_MS));
    expect(days.every((d) => rahuSpeed(d, 'mean') < 0)).toBe(true);
    const direct = days.find((d) => rahuSpeed(d, 'true') > 0);
    expect(direct).toBeDefined();
  });

  it('chart flags a direct true node as not retrograde (and Ketu matches)', () => {
    const days = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2026, 0, 1) + i * DAY_MS));
    const direct = days.find((d) => rahuSpeed(d, 'true') > 0) ?? new Date(NaN);
    const input: BirthInput = {
      date: { year: direct.getUTCFullYear(), month: direct.getUTCMonth() + 1, day: direct.getUTCDate() },
      time: { hour: 0, minute: 0 },
      latitude: 0,
      longitude: 0,
      zone: 'UTC',
      nodeType: 'true',
    };
    const chart = computeNatalChart(input);
    expect(vedicBody(chart.vedic, 'Rahu').retrograde).toBe(false);
    expect(vedicBody(chart.vedic, 'Ketu').retrograde).toBe(false);
  });
});

describe('parseToneRules validation', () => {
  it.each([
    ['out-of-range house', { ...rulesJson, eclipseSensitiveHouses: [1, 99] }],
    ['zero house', { ...rulesJson, eclipseSensitiveHouses: [0] }],
    ['NaN multiplier', { ...rulesJson, slowPlanetMultiplier: { ...rulesJson.slowPlanetMultiplier, Sun: Number.NaN } }],
    ['overlapping lists', { ...rulesJson, unfavourable: { ...rulesJson.unfavourable, Sun: [3, 8] } }],
    ['inverted thresholds', { ...rulesJson, thresholds: { supportive: -2, challenging: 2 } }],
  ])('rejects %s', (_label, raw) => {
    expect(() => parseToneRules(raw)).toThrow(TypeError);
  });
});

describe('scoreWindow', () => {
  const place = (house: number): TransitPlacement[] =>
    (['Sun', 'Mars', 'Jupiter', 'Saturn', 'Rahu', 'Ketu'] as const).map((body) => ({ body, siderealLongitude: 0, sign: 'Aries', houseFromLagna: house, houseFromMoon: house }));

  it('is supportive when every body is in its 11th (favourable for all)', () => {
    // each body: (1 × 1 + 0.5 × 1) × multiplier; Σ multipliers = 0.5+0.75+1.5+1.5+1+1 = 6.25 → 9.375
    expect(scoreWindow(place(11), [], null, rules)).toEqual({ score: 9.38, tone: 'supportive' });
  });

  it('is challenging with every body in the 8th plus peak Sade Sati', () => {
    expect(scoreWindow(place(8), [], 'peak', rules)).toEqual({ score: -11.37, tone: 'challenging' });
  });

  it('is mixed when every body sits in a neutral house', () => {
    expect(scoreWindow(place(5).filter((p) => p.body !== 'Jupiter'), [], null, rules)).toEqual({ score: 0, tone: 'mixed' });
  });

  it('penalises an eclipse only in a sensitive house', () => {
    const eclipse = (house: number) => ({ type: 'solar' as const, kind: 'total' as const, peak: new Date(0), siderealLongitude: 0, sign: 'Aries' as const, houseFromLagna: house, houseFromMoon: house });
    expect(scoreWindow([], [eclipse(1)], null, rules).score).toBe(-1);
    expect(scoreWindow([], [eclipse(11)], null, rules).score).toBe(0);
  });
});

it('Fixture B tone scores are stable (golden values)', () => {
  const natal = computeNatalChart(FIXTURE_A);
  const forecast = computeForecast({
    natal: { lagnaSignIndex: natal.vedic.lagna.signIndex, moonSignIndex: vedicBody(natal.vedic, 'Moon').signIndex },
    startYear: 2026,
    startMonth: 12,
    months: 4,
    zone: FIXTURE_A.zone,
    rules,
  });
  expect(forecast.map((w) => [w.score, w.tone])).toEqual([
    [-2.25, 'challenging'],
    [-0.75, 'mixed'],
    [-0.25, 'mixed'],
    [-0.75, 'mixed'],
    [-1, 'mixed'],
    [-1.75, 'challenging'],
    [-0.75, 'mixed'],
    [-0.62, 'mixed'],
  ]);
});
