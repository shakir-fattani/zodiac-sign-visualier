import { DateTime } from 'luxon';
import { describe, expect, it, vi } from 'vitest';
import { handleTimelineKey, type TimelineKeyEvent, type TimelineKeyOptions } from '../../src/components/timeline/useTimelineKeys';
import { momentCaption } from '../../src/lib/momentCaption';
import { MS } from '../../src/lib/timeScale';
import { initialMomentState, momentReducer } from '../../src/state/momentReducer';

const NY = 'America/New_York';
const nyBirth = DateTime.fromISO('1998-10-05T16:00', { zone: NY }).toMillis();
const nowMs = DateTime.fromISO('2026-11-27T01:33', { zone: 'Asia/Karachi' }).toMillis();

describe('stepCursor uses calendar days in the birth zone (Gemini port review #3)', () => {
  it('stays on 4:00 pm local across the November fall-back and advances the age', () => {
    const s0 = { ...initialMomentState(nyBirth, NY, nowMs), cursorMs: DateTime.fromISO('2026-10-31T16:00', { zone: NY }).toMillis() };
    const s1 = momentReducer(s0, { type: 'stepCursor', steps: 1 });
    expect(DateTime.fromMillis(s1.cursorMs, { zone: NY }).toFormat('yyyy-MM-dd HH:mm')).toBe('2026-11-01 16:00');
    const s2 = momentReducer(s1, { type: 'stepCursor', steps: 1 });
    expect(DateTime.fromMillis(s2.cursorMs, { zone: NY }).toFormat('yyyy-MM-dd HH:mm')).toBe('2026-11-02 16:00');
  });

  it('still steps by the hour below day zoom', () => {
    const s0 = momentReducer(initialMomentState(nyBirth, NY, nowMs), { type: 'zoomTo', spanMs: 6 * MS.hour });
    expect(momentReducer(s0, { type: 'stepCursor', steps: 2 }).cursorMs - s0.cursorMs).toBe(2 * MS.hour);
  });
});

describe('momentCaption birthday edges (Gemini port review #6)', () => {
  const zone = 'Asia/Karachi';
  const birth = DateTime.fromISO('1998-10-05T16:00', { zone }).toMillis();
  const at = (iso: string) => DateTime.fromISO(iso, { zone }).toMillis();

  it('calls the evening of the birth day the first day, not the 0th birthday', () => {
    expect(momentCaption(at('1998-10-05T17:00'), birth, nowMs, zone, 0, [])).toEqual({ kind: 'firstDay' });
  });

  it('names the 40th birthday on its morning, before the birth time (age still reads 39)', () => {
    expect(momentCaption(at('2038-10-05T10:00'), birth, nowMs, zone, 39, [])).toEqual({ kind: 'birthday', age: 40 });
  });
});

describe('timeline keys (Gemini port review #1, #2)', () => {
  const opts = (calls: string[]): TimelineKeyOptions => ({
    state: initialMomentState(nyBirth, NY, nowMs),
    dispatch: vi.fn((a) => calls.push(`dispatch:${a.type}`)),
    width: 800,
    onInteract: () => calls.push('interact'),
    onToday: () => calls.push('today'),
    onTogglePlay: () => calls.push('togglePlay'),
  });
  const key = (k: string): TimelineKeyEvent => ({ key: k, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false, preventDefault: () => undefined });

  it('signals interaction before T starts the Today jump (so the jump is not cancelled)', () => {
    const calls: string[] = [];
    handleTimelineKey(key('t'), opts(calls));
    expect(calls).toEqual(['interact', 'today']);
  });

  it('pauses playback when a key moves the cursor by hand', () => {
    const calls: string[] = [];
    handleTimelineKey(key('ArrowRight'), opts(calls));
    expect(calls).toEqual(['interact', 'dispatch:pause', 'dispatch:stepCursor']);
  });

  it('ignores unrelated keys and modified keys', () => {
    const calls: string[] = [];
    handleTimelineKey(key('x'), opts(calls));
    handleTimelineKey({ ...key('ArrowRight'), ctrlKey: true }, opts(calls));
    expect(calls).toEqual([]);
  });
});
