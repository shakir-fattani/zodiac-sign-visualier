import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';
import { computeTicks, lifetimeBounds, MS, snapCursor, timeToX, xToTime, zoomAround } from '../../src/lib/timeScale';
import { ensureVisible, initialMomentState, momentReducer } from '../../src/state/momentReducer';

const NY = 'America/New_York';
const local = (t: number, zone: string) => DateTime.fromMillis(t, { zone });

describe('ticks across DST (Gemini review #4)', () => {
  it('6-hour ticks stay on 00/06/12/18 local across the November fall-back', () => {
    const start = DateTime.fromISO('2026-10-31T18:00', { zone: NY }).toMillis();
    const ticks = computeTicks({ startMs: start, spanMs: 2 * MS.day }, 900, NY);
    const hours = ticks.major.map((m) => local(m.t, NY).hour);
    expect(hours.length).toBeGreaterThan(3);
    hours.forEach((h) => expect(h % 6).toBe(0));
  });

  it('6-hour ticks stay on wall-clock multiples across the March spring-forward', () => {
    const start = DateTime.fromISO('2026-03-07T18:00', { zone: NY }).toMillis();
    computeTicks({ startMs: start, spanMs: 2 * MS.day }, 900, NY).major.forEach((m) => expect(local(m.t, NY).hour % 6).toBe(0));
  });

  it('day ticks return to midnight after a midnight DST jump (Havana)', () => {
    const zone = 'America/Havana';
    const start = DateTime.fromISO('2026-03-07T00:00', { zone }).toMillis();
    const ticks = computeTicks({ startMs: start, spanMs: 7 * MS.day }, 900, zone);
    const notMidnight = ticks.major.filter((m) => local(m.t, zone).hour !== 0);
    expect(notMidnight.length).toBeLessThanOrEqual(1); // only the day whose midnight does not exist
  });

  it('labels the repeated fall-back hour distinctly', () => {
    const start = DateTime.fromISO('2026-11-01T00:00', { zone: NY }).toMillis();
    const labels = computeTicks({ startMs: start, spanMs: 4 * MS.hour }, 900, NY).major.map((m) => m.label);
    expect(new Set(labels).size).toBe(labels.length);
  });
});

describe('snapCursor keeps the birth wall-clock time across DST (Gemini review #5)', () => {
  it('snaps to 12:00 local six months later, not 11:00', () => {
    const birth = DateTime.fromISO('2000-07-15T12:00', { zone: NY }).toMillis();
    const target = DateTime.fromISO('2001-01-15T12:20', { zone: NY }).toMillis();
    const snapped = snapCursor(target, { startMs: birth, spanMs: MS.year }, birth, NY);
    expect(local(snapped, NY).toFormat('yyyy-MM-dd HH:mm')).toBe('2001-01-15 12:00');
  });
});

describe('zoomAround with a clamped span (Gemini review #3)', () => {
  it('keeps the anchor pixel when the requested span is below 1 h', () => {
    const birth = Date.parse('1998-10-05T11:00:00Z');
    const bounds = lifetimeBounds(birth, 'Asia/Karachi');
    const view = { startMs: birth + 10 * MS.year, spanMs: 2 * MS.hour };
    const anchor = xToTime(600, view, 800);
    const zoomed = zoomAround(view, 0.5 * MS.hour, anchor, bounds);
    expect(zoomed.spanMs).toBe(MS.hour);
    expect(timeToX(anchor, zoomed, 800)).toBeCloseTo(600, 6);
  });
});

describe('reducer robustness (Gemini review #1, #8)', () => {
  const s0 = initialMomentState(Date.parse('1998-10-05T11:00:00Z'), 'Asia/Karachi', Date.parse('2026-11-26T12:00:00Z'));

  it('ignores NaN / infinite ticks', () => {
    const playing = momentReducer(s0, { type: 'play' });
    expect(momentReducer(playing, { type: 'tick', elapsedMs: Number.NaN }).cursorMs).toBe(s0.cursorMs);
    expect(momentReducer(playing, { type: 'tick', elapsedMs: Number.POSITIVE_INFINITY }).cursorMs).toBe(s0.cursorMs);
  });

  it('ensureVisible clamps an over-wide view and keeps identity when nothing moves', () => {
    const bounds = { minMs: 0, maxMs: 1000 };
    expect(ensureVisible({ startMs: 0, spanMs: 2000 }, 500, bounds).spanMs).toBe(1000);
    const view = { startMs: 0, spanMs: 1000 };
    expect(ensureVisible(view, 10, bounds)).toBe(view);
  });
});
