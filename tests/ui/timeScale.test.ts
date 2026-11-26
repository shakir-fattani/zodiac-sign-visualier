import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';
import {
  clampView,
  computeTicks,
  isFineZoom,
  keyStepMs,
  lifetimeBounds,
  MS,
  nearestLevelIndex,
  panBy,
  snapCursor,
  steppedLevel,
  timeToX,
  xToTime,
  ZOOM_LEVELS,
  zoomAround,
} from '../../src/lib/timeScale';

const birth = Date.parse('1998-10-05T11:00:00Z');
const zone = 'Asia/Karachi';
const bounds = lifetimeBounds(birth, zone);

describe('bounds and clamping', () => {
  it('spans exactly 100 calendar years in the birth zone', () => {
    expect(new Date(bounds.maxMs).toISOString()).toBe('2098-10-05T11:00:00.000Z');
  });

  it('keeps the view inside the lifetime and the span within [1 h, lifetime]', () => {
    expect(clampView({ startMs: birth - MS.year, spanMs: MS.year }, bounds).startMs).toBe(birth);
    expect(clampView({ startMs: bounds.maxMs, spanMs: MS.year }, bounds).startMs).toBe(bounds.maxMs - MS.year);
    expect(clampView({ startMs: birth, spanMs: 1 }, bounds).spanMs).toBe(MS.hour);
    expect(clampView({ startMs: birth, spanMs: 1e15 }, bounds).spanMs).toBe(bounds.maxMs - bounds.minMs);
  });
});

describe('mapping, zoom and pan', () => {
  const view = { startMs: birth + 10 * MS.year, spanMs: MS.year };

  it('maps time ↔ pixels both ways', () => {
    const t = birth + 10.25 * MS.year;
    expect(timeToX(t, view, 800)).toBeCloseTo(200, 6);
    expect(xToTime(200, view, 800)).toBeCloseTo(t, 0);
  });

  it('zooming keeps the anchor at the same pixel', () => {
    const anchor = xToTime(300, view, 800);
    const zoomed = zoomAround(view, MS.month, anchor, bounds);
    expect(timeToX(anchor, zoomed, 800)).toBeCloseTo(300, 6);
    expect(zoomed.spanMs).toBe(MS.month);
  });

  it('pans and clamps at the lifetime edges', () => {
    expect(panBy(view, MS.year, bounds).startMs).toBe(view.startMs + MS.year);
    expect(panBy(view, -100 * MS.year, bounds).startMs).toBe(birth);
  });

  it('steps through the named zoom levels', () => {
    expect(nearestLevelIndex(MS.year * 1.1)).toBe(3);
    expect(steppedLevel(MS.year, 1).id).toBe('3mo');
    expect(steppedLevel(MS.year, -1).id).toBe('5y');
    expect(steppedLevel(ZOOM_LEVELS[0]?.spanMs ?? 0, -1).id).toBe('100y');
    expect(steppedLevel(MS.hour, 1).id).toBe('1h');
  });
});

describe('cursor resolution', () => {
  it('snaps to whole days from birth above day zoom, to minutes at day zoom and below', () => {
    const coarse = { startMs: birth, spanMs: MS.year };
    const fine = { startMs: birth, spanMs: MS.day };
    expect(snapCursor(birth + 3.4 * MS.day, coarse, birth, zone)).toBe(birth + 3 * MS.day);
    expect(snapCursor(birth + 3.6 * MS.day, coarse, birth, zone)).toBe(birth + 4 * MS.day);
    expect(isFineZoom(fine)).toBe(true);
    expect(snapCursor(birth + 90_500, fine, birth, zone) % MS.minute).toBe(0);
  });

  it('arrow step is a day, or an hour below day zoom', () => {
    expect(keyStepMs({ startMs: 0, spanMs: MS.year })).toBe(MS.day);
    expect(keyStepMs({ startMs: 0, spanMs: MS.day })).toBe(MS.day);
    expect(keyStepMs({ startMs: 0, spanMs: 6 * MS.hour })).toBe(MS.hour);
  });
});

describe('ticks', () => {
  const local = (t: number) => DateTime.fromMillis(t, { zone });

  it('uses decade labels across the whole lifetime', () => {
    const ticks = computeTicks({ startMs: bounds.minMs, spanMs: bounds.maxMs - bounds.minMs }, 1000, zone);
    expect(ticks.major.map((m) => m.label)).toEqual(['2000', '2010', '2020', '2030', '2040', '2050', '2060', '2070', '2080', '2090']);
    ticks.major.forEach((m) => expect(local(m.t).toFormat('MM-dd HH:mm')).toBe('01-01 00:00'));
  });

  it('uses month or day ticks aligned to local midnight when zoomed in', () => {
    const start = DateTime.fromISO('2027-01-10T00:00', { zone }).toMillis();
    const ticks = computeTicks({ startMs: start, spanMs: MS.month }, 1000, zone);
    expect(ticks.major.length).toBeGreaterThan(3);
    ticks.major.forEach((m) => expect(local(m.t).toFormat('HH:mm')).toBe('00:00'));
    expect(ticks.minor.length).toBeGreaterThan(ticks.major.length);
  });

  it('uses hour labels at 6 h zoom', () => {
    const start = DateTime.fromISO('2027-01-10T06:00', { zone }).toMillis();
    const ticks = computeTicks({ startMs: start, spanMs: 6 * MS.hour }, 900, zone);
    expect(ticks.major[0]?.label).toBe('06:00');
    ticks.major.forEach((m) => expect(local(m.t).minute % 15).toBe(0));
  });

  it('keeps tick counts bounded by width', () => {
    const ticks = computeTicks({ startMs: bounds.minMs, spanMs: bounds.maxMs - bounds.minMs }, 320, zone);
    expect(ticks.major.length + ticks.minor.length).toBeLessThanOrEqual(Math.ceil(320 / 10) + 2);
  });
});
