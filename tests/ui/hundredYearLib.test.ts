import { describe, expect, it } from 'vitest';
import { DateTime } from 'luxon';
import { birthdayAt } from '../../src/astro/milestones';
import { flingDone, flingStep, pushSample, releaseVelocity } from '../../src/lib/fling';
import { jumpTargets, msToZonedInput, zonedInputToMs } from '../../src/lib/jumpTargets';
import { laneCovers, laneInterval, laneRequest } from '../../src/lib/laneWindow';
import { momentCaption, ordinal } from '../../src/lib/momentCaption';
import { leadingUnits, relativeParts } from '../../src/lib/relativeTime';
import { lifetimeBounds, MS } from '../../src/lib/timeScale';

const zone = 'Asia/Karachi';
const birth = Date.parse('1998-10-05T11:00:00Z'); // 16:00 in Karachi
const now = Date.parse('2026-11-27T08:00:00Z');
const bounds = lifetimeBounds(birth, zone);

describe('jumpTargets', () => {
  const targets = jumpTargets(birth, zone, now, bounds);

  it('lands age jumps exactly on the birth wall-clock time', () => {
    const age40 = targets.find((j) => j.id === 'age' && j.age === 40);
    expect(age40?.ms).toBe(birthdayAt(birth, zone, 40));
    const local = DateTime.fromMillis(age40?.ms ?? 0, { zone });
    expect(local.toFormat('yyyy-MM-dd HH:mm')).toBe('2038-10-05 16:00');
  });

  it('offers today, next year and the next birthday', () => {
    expect(targets.map((j) => j.id)).toEqual(['today', 'nextYear', 'birthday', 'age', 'age', 'age']);
    const bday = targets.find((j) => j.id === 'birthday');
    expect(bday && 'age' in bday ? bday.age : 0).toBe(29);
    const next = targets.find((j) => j.id === 'nextYear');
    expect(DateTime.fromMillis(next?.ms ?? 0, { zone }).toFormat('yyyy-MM-dd HH:mm')).toBe('2027-11-27 13:00');
  });

  it('round-trips zoned input', () => {
    const ms = zonedInputToMs('2040-03-21', '21:30', zone);
    expect(ms).not.toBeNull();
    expect(msToZonedInput(ms ?? 0, zone)).toEqual({ date: '2040-03-21', time: '21:30' });
    expect(zonedInputToMs('21/03/2040', '21:30', zone)).toBeNull();
  });
});

describe('relativeParts', () => {
  it('is "now" within half an hour', () => {
    expect(relativeParts(now + 10 * MS.minute, now, zone).relation).toBe('now');
  });

  it('counts calendar years and months into the future and past', () => {
    const p = relativeParts(DateTime.fromMillis(now, { zone }).plus({ years: 1, months: 11 }).toMillis(), now, zone);
    expect(p).toMatchObject({ relation: 'future', years: 1, months: 11, days: 0 });
    expect(leadingUnits(p)).toEqual([
      { unit: 'years', value: 1 },
      { unit: 'months', value: 11 },
    ]);
    const past = relativeParts(birth, now, zone);
    expect(past.relation).toBe('past');
    expect(past.years).toBe(28);
  });

  it('uses hours only under a day', () => {
    expect(leadingUnits(relativeParts(now + 5 * MS.hour, now, zone))).toEqual([{ unit: 'hours', value: 5 }]);
    expect(leadingUnits(relativeParts(now + 2 * MS.day + 3 * MS.hour, now, zone))).toEqual([{ unit: 'days', value: 2 }]);
  });
});

describe('momentCaption', () => {
  const caption = (ms: number, age: number) => momentCaption(ms, birth, now, zone, age, [{ id: 'sat0', ms: birth + 29.4 * MS.year }]);

  it('names birth, today, birthdays and milestones', () => {
    expect(caption(birth, 0)).toEqual({ kind: 'birth' });
    expect(caption(now + MS.hour, 28)).toEqual({ kind: 'today' });
    expect(caption(birthdayAt(birth, zone, 35), 35)).toEqual({ kind: 'birthday', age: 35 });
    expect(caption(birth + 29.4 * MS.year + MS.hour, 29)).toEqual({ kind: 'milestone', id: 'sat0' });
  });

  it('names the year of life, past or future', () => {
    expect(caption(now + 400 * MS.day, 29)).toEqual({ kind: 'future', yearOfLife: 30 });
    expect(caption(now - 400 * MS.day, 27)).toEqual({ kind: 'past', yearOfLife: 28 });
  });

  it('writes ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 42, 101].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '42nd', '101st']);
  });
});

describe('laneWindow', () => {
  const view = { startMs: now - MS.year / 2, spanMs: MS.year };

  it('pads the request one span either side and samples about every 4 px', () => {
    const req = laneRequest(view, 800, bounds);
    expect(req?.startMs).toBe(view.startMs - view.spanMs);
    expect(req?.endMs).toBe(view.startMs + 2 * view.spanMs);
    expect(req?.samples).toBe(600);
    expect(req?.refine).toBe(false);
    expect(laneInterval(view, 800)).toBeCloseTo(MS.year / 200);
  });

  it('reuses a cached lane while panning inside it, and recomputes when zooming in', () => {
    const req = laneRequest(view, 800, bounds);
    if (!req) throw new Error('no request');
    expect(laneCovers(req, { ...view, startMs: view.startMs + 0.5 * MS.year }, 800, bounds)).toBe(true);
    expect(laneCovers(req, { ...view, startMs: view.startMs + 1.5 * MS.year }, 800, bounds)).toBe(false);
    expect(laneCovers(req, { startMs: now, spanMs: MS.month }, 800, bounds)).toBe(false);
  });

  it('refines edges at a month or less, and clamps to the lifetime', () => {
    expect(laneRequest({ startMs: now, spanMs: MS.month }, 800, bounds)?.refine).toBe(true);
    expect(laneRequest({ startMs: birth, spanMs: MS.year }, 800, bounds)?.startMs).toBe(birth);
  });
});

describe('fling', () => {
  it('measures release velocity over the last ~110 ms', () => {
    let s = pushSample([], { t: 0, x: 0 });
    s = pushSample(s, { t: 900, x: 10 });
    s = pushSample(s, { t: 1000, x: 110 });
    expect(releaseVelocity(s, 1000)).toBeCloseTo(1000);
    expect(releaseVelocity(s, 2000)).toBe(0);
  });

  it('decays and stops', () => {
    let v = 1000;
    let travelled = 0;
    for (let i = 0; i < 200 && !flingDone(v, 20); i += 1) {
      const step = flingStep(v, 1 / 60);
      travelled += step.delta;
      v = step.velocity;
    }
    expect(flingDone(v, 20)).toBe(true);
    expect(travelled).toBeGreaterThan(250);
    expect(travelled).toBeLessThan(320);
    expect(flingStep(1000, 5).delta).toBeCloseTo(50);
  });
});

describe('flingInterrupted', () => {
  it('ignores day snapping but notices a jump', async () => {
    const { flingInterrupted } = await import('../../src/lib/fling');
    expect(flingInterrupted(now + MS.day, now, MS.year)).toBe(false);
    expect(flingInterrupted(now + 400 * MS.day, now, MS.year)).toBe(true);
  });
});
