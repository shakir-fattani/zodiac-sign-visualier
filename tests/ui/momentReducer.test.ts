import { describe, expect, it } from 'vitest';
import { MS } from '../../src/lib/timeScale';
import { ensureVisible, initialMomentState, momentReducer, PLAYBACK_SPEEDS } from '../../src/state/momentReducer';

const birth = Date.parse('1998-10-05T11:00:00Z');
const now = Date.parse('2026-11-26T12:00:00Z');
const zone = 'Asia/Karachi';
const s0 = initialMomentState(birth, zone, now);

describe('initial state', () => {
  it('starts at now with a one-year view around it', () => {
    expect(s0.cursorMs).toBe(now);
    expect(s0.view.spanMs).toBe(MS.year);
    expect(s0.cursorMs).toBeGreaterThan(s0.view.startMs);
    expect(s0.cursorMs).toBeLessThan(s0.view.startMs + s0.view.spanMs);
  });

  it('clamps "now" into the lifetime', () => {
    expect(initialMomentState(birth, zone, birth - MS.year).cursorMs).toBe(birth);
    const late = initialMomentState(birth, zone, birth + 200 * MS.year);
    expect(late.cursorMs).toBe(late.bounds.maxMs);
  });
});

describe('cursor', () => {
  it('snaps to whole days from birth and keeps the cursor visible', () => {
    const s = momentReducer(s0, { type: 'setCursor', t: birth + 5000.4 * MS.day });
    expect(s.cursorMs).toBe(birth + 5000 * MS.day);
    expect(s.cursorMs).toBeGreaterThanOrEqual(s.view.startMs);
    expect(s.cursorMs).toBeLessThanOrEqual(s.view.startMs + s.view.spanMs);
  });

  it('steps by a day, or by an hour when zoomed below a day', () => {
    expect(momentReducer(s0, { type: 'stepCursor', steps: 1 }).cursorMs).toBe(now + MS.day);
    const fine = momentReducer(s0, { type: 'zoomTo', spanMs: 6 * MS.hour });
    expect(momentReducer(fine, { type: 'stepCursor', steps: -2 }).cursorMs).toBe(now - 2 * MS.hour);
  });

  it('never leaves the lifetime', () => {
    expect(momentReducer(s0, { type: 'setCursor', t: 0, snap: false }).cursorMs).toBe(birth);
  });
});

describe('zoom', () => {
  it('zooms in one level around the cursor', () => {
    const s = momentReducer(s0, { type: 'zoom', direction: 1 });
    expect(s.view.spanMs).toBe(3 * MS.month);
    const frac0 = (s0.cursorMs - s0.view.startMs) / s0.view.spanMs;
    const frac1 = (s.cursorMs - s.view.startMs) / s.view.spanMs;
    expect(frac1).toBeCloseTo(frac0, 9);
  });
});

describe('playback', () => {
  it('advances by speed × elapsed time only while playing', () => {
    expect(momentReducer(s0, { type: 'tick', elapsedMs: 1000 })).toBe(s0);
    const playing = momentReducer(s0, { type: 'play' });
    const s = momentReducer(playing, { type: 'tick', elapsedMs: 500 });
    expect(s.cursorMs).toBe(now + PLAYBACK_SPEEDS['1d'] / 2);
  });

  it('runs in reverse and at other speeds', () => {
    const s = [{ type: 'play' }, { type: 'reverse' }, { type: 'setSpeed', speed: '1h' }, { type: 'tick', elapsedMs: 2000 }] as const;
    const out = s.reduce(momentReducer, s0);
    expect(out.cursorMs).toBe(now - 2 * MS.hour);
  });

  it('stops at the lifetime edge and will not restart past it', () => {
    const atBirth = { ...s0, cursorMs: birth + MS.hour, playing: true, direction: -1 as const };
    const stopped = momentReducer(atBirth, { type: 'tick', elapsedMs: 1000 });
    expect(stopped.cursorMs).toBe(birth);
    expect(stopped.playing).toBe(false);
    expect(momentReducer(stopped, { type: 'play' }).playing).toBe(false);
  });

  it('auto-pans the view to follow the playing cursor', () => {
    const playing = momentReducer({ ...s0, speed: '1mo' }, { type: 'play' });
    const s = momentReducer(playing, { type: 'tick', elapsedMs: 12_000 });
    expect(s.cursorMs).toBeLessThanOrEqual(s.view.startMs + s.view.spanMs);
  });
});

it('ensureVisible leaves an already-visible time alone', () => {
  expect(ensureVisible(s0.view, now, s0.bounds)).toBe(s0.view);
});

describe('jumps and tape drags', () => {
  it('centres the view on an exact jump target without snapping', () => {
    const target = now + 3 * MS.year + 123_456;
    const s = momentReducer(s0, { type: 'centerOn', t: target });
    expect(s.cursorMs).toBe(target);
    expect(s.view.startMs + s.view.spanMs / 2).toBeCloseTo(target, -1);
  });

  it('moves view and cursor together on a tape drag, snapping the cursor to birth wall-clock days', () => {
    const view = { startMs: s0.view.startMs + 40 * MS.day, spanMs: s0.view.spanMs };
    const s = momentReducer(s0, { type: 'moveTape', t: now + 40.3 * MS.day, view });
    expect(s.view.startMs).toBe(view.startMs);
    expect((s.cursorMs - birth) % MS.day).toBe(0);
  });
});
