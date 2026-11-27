import { DateTime } from 'luxon';
import { signLanes, type LaneBody, type LaneSystem } from './moment';
import type { NodeType } from './nodes';

const DAY_MS = 86_400_000;
const YEAR_MS = 365.2425 * DAY_MS;
/** Search window per chunk; daily sampling within it, bisection to the hour at edges. */
const CHUNK_MS = YEAR_MS;
const SAMPLES_PER_CHUNK = 366;

function birthIn(birthMs: number, zone: string): DateTime {
  const dt = DateTime.fromMillis(birthMs, { zone });
  if (!dt.isValid) throw new RangeError(`Invalid zone: ${zone}`);
  return dt;
}

/** The instant someone born at `birthMs` turns `age`: the birth wall-clock time on the birthday, in the birth zone. */
export function birthdayAt(birthMs: number, zone: string, age: number): number {
  if (!Number.isInteger(age) || age < 0) throw new RangeError('Age must be a non-negative integer');
  return birthIn(birthMs, zone).plus({ years: age }).toMillis();
}

/** The next birthday strictly after `nowMs` (at the birth wall-clock time), and the age reached then. */
export function nextBirthday(birthMs: number, zone: string, nowMs: number): { ms: number; age: number } {
  const birth = birthIn(birthMs, zone);
  const now = DateTime.fromMillis(nowMs, { zone });
  let age = Math.max(1, Math.floor(now.diff(birth, 'years').years));
  while (birth.plus({ years: age }).toMillis() <= nowMs) age += 1;
  return { ms: birth.plus({ years: age }).toMillis(), age };
}

/** The same local wall-clock time one calendar year after `nowMs`, in `zone`. */
export function sameTimeNextYear(nowMs: number, zone: string): number {
  return DateTime.fromMillis(nowMs, { zone }).plus({ years: 1 }).toMillis();
}

/** Options for ingress searches. */
export interface IngressOptions {
  system: LaneSystem;
  nodeType?: NodeType;
}

/** All instants in (fromMs, untilMs] at which `body` enters `signIndex`, accurate to about an hour. */
export function ingressesInto(body: LaneBody, signIndex: number, fromMs: number, untilMs: number, options: IngressOptions): number[] {
  if (!(untilMs > fromMs)) return [];
  const out: number[] = [];
  for (let start = fromMs; start < untilMs; start += CHUNK_MS) {
    const end = Math.min(untilMs, start + CHUNK_MS);
    const segs = signLanes(body, new Date(start), new Date(end), { samples: SAMPLES_PER_CHUNK, system: options.system, nodeType: options.nodeType, refine: true });
    // Skip the first segment of each chunk: it starts at the chunk edge, not at an ingress.
    segs.slice(1).forEach((s) => {
      if (s.signIndex === signIndex) out.push(s.start.getTime());
    });
  }
  return out;
}

/** The next time `body` enters `signIndex` after `fromMs` (searching up to `untilMs`), or null. */
export function nextIngress(body: LaneBody, signIndex: number, fromMs: number, untilMs: number, options: IngressOptions): number | null {
  for (let start = fromMs; start < untilMs; start += CHUNK_MS) {
    const hit = ingressesInto(body, signIndex, start, Math.min(untilMs, start + CHUNK_MS), options)[0];
    if (hit !== undefined) return hit;
  }
  return null;
}

/** Minimum spacing between counted returns, so brief retrograde re-entries are not counted twice. */
export const RETURN_MIN_GAP_YEARS: Partial<Record<LaneBody, number>> = { Jupiter: 6, Saturn: 15 };

/**
 * Sign returns: the first entry of `body` into its natal sign in each cycle after birth (retrograde re-entries within
 * the minimum gap are merged into the first).
 */
export function signReturns(body: LaneBody, natalSignIndex: number, birthMs: number, untilMs: number, options: IngressOptions): number[] {
  return firstOfCycles(ingressesInto(body, natalSignIndex, birthMs, untilMs, options), returnGapMs(body));
}

/** Minimum spacing between counted returns of `body`, in ms. */
export function returnGapMs(body: LaneBody): number {
  return (RETURN_MIN_GAP_YEARS[body] ?? 0) * YEAR_MS;
}

/** Keeps the first instant of each cycle: drops instants closer than `gapMs` to the previously kept one. */
export function firstOfCycles(times: readonly number[], gapMs: number): number[] {
  return times.reduce<number[]>((kept, t) => {
    const last = kept[kept.length - 1];
    return last === undefined || t - last >= gapMs ? [...kept, t] : kept;
  }, []);
}
