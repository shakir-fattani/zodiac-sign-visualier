import { describe, expect, it } from 'vitest';
import { ascendantRangeTable, boundarySensitivity, lagnaChanges } from '../../src/astro/sensitivity';
import { FIXTURE_A } from './fixtures';

describe('Boundary sensitivity — Fixture A', () => {
  const notes = boundarySensitivity(FIXTURE_A);

  it('flags the Western ascendant (Aquarius ≈ 28°) as close to Pisces, changing with a later birth time', () => {
    const asc = notes.find((n) => n.point === 'western-ascendant');
    expect(asc).toBeDefined();
    expect(asc?.current).toBe('Aquarius');
    expect(asc?.next).toBe('Pisces');
    expect(asc?.direction).toBe('later');
    expect(asc?.distanceDeg).toBeLessThan(3);
    expect(asc?.changeAtLocal).toMatch(/^1998-10-05 16:0\d$/);
  });

  it('does not flag points far from boundaries', () => {
    expect(notes.find((n) => n.point === 'vedic-lagna')).toBeUndefined();
    expect(notes.find((n) => n.point === 'vedic-moon')).toBeUndefined();
  });
});

describe('Time range 10:00–13:00 — Fixture A date', () => {
  const rows = ascendantRangeTable(FIXTURE_A, { hour: 10, minute: 0 }, { hour: 13, minute: 0 });

  it('samples every 15 minutes inclusive', () => {
    expect(rows).toHaveLength(13);
    expect(rows[0]?.localTime).toBe('10:00');
    expect(rows[12]?.localTime).toBe('13:00');
  });

  it('keeps the Moon in sidereal Pisces throughout', () => {
    expect(new Set(rows.map((r) => r.moonSiderealSign))).toEqual(new Set(['Pisces']));
  });

  it('has the Vedic Lagna change from Scorpio to Sagittarius at about 11:55', () => {
    expect(rows[0]?.vedicLagna.sign).toBe('Scorpio');
    expect(rows[12]?.vedicLagna.sign).toBe('Sagittarius');
    const changes = lagnaChanges(FIXTURE_A, rows);
    expect(changes).toHaveLength(1);
    expect(changes[0]?.from).toBe('Scorpio');
    expect(changes[0]?.to).toBe('Sagittarius');
    const [h, m] = (changes[0]?.atLocal.slice(11) ?? '').split(':').map(Number);
    const minutes = (h ?? 0) * 60 + (m ?? 0);
    expect(Math.abs(minutes - (11 * 60 + 55))).toBeLessThanOrEqual(10);
  });

  it('rejects an inverted range', () => {
    expect(() => ascendantRangeTable(FIXTURE_A, { hour: 13, minute: 0 }, { hour: 10, minute: 0 })).toThrow(RangeError);
  });
});
