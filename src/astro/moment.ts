import { DateTime } from 'luxon';
import { bisectTime, houseFromSign, signIndex, signNameOf, toSignPosition, type SignName, type SignPosition } from './angles';
import { lahiriAyanamsa } from './ayanamsa';
import { vedicBody, vedicChartAt, westernChartAt, type NatalChart, type VedicBodyId, type VedicChart, type WesternChart } from './chart';
import { houseOf } from './houses';
import { ketuFromRahu, rahuLongitude, rahuSpeed, type NodeType } from './nodes';
import { CLASSICAL_PLANETS, longitudeSpeed, PLANETS, tropicalLongitude, type PlanetId } from './planets';
import { toSidereal } from './vedic';

const MS_PER_DAY = 86_400_000;
const HOUR_MS = 3_600_000;

/** Age at a moment, by the calendar in the birth zone. */
export interface Age {
  years: number;
  months: number;
  days: number;
  /** Whole calendar days elapsed since birth in the birth zone (a 23 h or 25 h DST day still counts as one). */
  totalDays: number;
}

/**
 * Calendar age at `moment` for someone born at `birth`, counted in the birth zone (luxon calendar arithmetic, so month
 * lengths and DST are respected). A 29 Feb birth gains a year on 28 Feb in common years; a birth on the 31st gains a
 * month on the last day of shorter months. Throws a RangeError for moments before birth.
 */
export function ageAt(birth: Date, moment: Date, zone: string): Age {
  if (moment.getTime() < birth.getTime()) throw new RangeError('Moment is before birth');
  const from = DateTime.fromJSDate(birth, { zone });
  const to = DateTime.fromJSDate(moment, { zone });
  if (!from.isValid || !to.isValid) throw new RangeError(`Invalid zone: ${zone}`);
  const diff = to.diff(from, ['years', 'months', 'days']).toObject();
  return {
    years: diff.years ?? 0,
    months: diff.months ?? 0,
    days: Math.floor(diff.days ?? 0),
    totalDays: Math.floor(to.diff(from, 'days').days),
  };
}

/** Options for transit computation. */
export interface TransitOptions {
  /** Compute speeds / retrograde flags (default true). Set false while scrubbing for speed. */
  includeSpeed?: boolean;
  /** Lunar node model (default: the natal chart's). */
  nodeType?: NodeType;
}

/** A Western transit point placed in the natal (Placidus or fallback) houses. */
export interface WesternTransit extends SignPosition {
  id: PlanetId;
  /** Null when speeds were skipped. */
  retrograde: boolean | null;
  natalHouse: number;
}

/** A Vedic transit point with houses counted from the natal Lagna and natal Moon. */
export interface VedicTransit extends SignPosition {
  id: VedicBodyId;
  /** Null when speeds were skipped. */
  retrograde: boolean | null;
  houseFromLagna: number;
  houseFromMoon: number;
}

/** Transits at a moment, laid over a natal chart. */
export interface TransitsOverNatal {
  moment: Date;
  western: WesternTransit[];
  vedic: VedicTransit[];
}

function retroFlag(speed: () => number, include: boolean): boolean | null {
  return include ? speed() < 0 : null;
}

/** Planet positions at `moment` placed over a natal chart (Western natal houses; Vedic houses from Lagna and Moon). */
export function transitsOverNatal(moment: Date, natal: NatalChart, options: TransitOptions = {}): TransitsOverNatal {
  const includeSpeed = options.includeSpeed ?? true;
  const nodeType = options.nodeType ?? natal.vedic.nodeType;
  const tropical = new Map(PLANETS.map((id) => [id, tropicalLongitude(id, moment)] as const));
  const western = PLANETS.map((id) => {
    const lon = tropical.get(id) ?? 0;
    return { ...toSignPosition(lon), id, retrograde: retroFlag(() => longitudeSpeed(id, moment), includeSpeed), natalHouse: houseOf(lon, natal.western.cusps) };
  });
  const ayan = lahiriAyanamsa(moment);
  const rahu = rahuLongitude(moment, nodeType);
  const nodeRetro = retroFlag(() => rahuSpeed(moment, nodeType), includeSpeed);
  const points: { id: VedicBodyId; tropical: number; retrograde: boolean | null }[] = [
    ...CLASSICAL_PLANETS.map((id) => ({ id, tropical: tropical.get(id) ?? 0, retrograde: western.find((w) => w.id === id)?.retrograde ?? null })),
    { id: 'Rahu', tropical: rahu, retrograde: nodeRetro },
    { id: 'Ketu', tropical: ketuFromRahu(rahu), retrograde: nodeRetro },
  ];
  const lagnaIdx = natal.vedic.lagna.signIndex;
  const moonIdx = vedicBody(natal.vedic, 'Moon').signIndex;
  const vedic = points.map((p) => {
    const pos = toSignPosition(toSidereal(p.tropical, ayan));
    return { ...pos, id: p.id, retrograde: p.retrograde, houseFromLagna: houseFromSign(pos.signIndex, lagnaIdx), houseFromMoon: houseFromSign(pos.signIndex, moonIdx) };
  });
  return { moment, western, vedic };
}

/** A full chart cast for an arbitrary moment and place. */
export interface MomentChart {
  moment: Date;
  western: WesternChart;
  vedic: VedicChart;
}

/** Casts a full Western + Vedic chart for `moment` at a place ("as if someone were born then"). */
export function momentChart(moment: Date, latitude: number, longitude: number, nodeType: NodeType = 'mean'): MomentChart {
  return { moment, western: westernChartAt(moment, latitude, longitude), vedic: vedicChartAt(moment, latitude, longitude, nodeType) };
}

/** Bodies that can be drawn as sign lanes. */
export type LaneBody = PlanetId | 'Rahu' | 'Ketu';

/** Zodiac used for a lane. */
export type LaneSystem = 'tropical' | 'sidereal';

/** One run of a body through a sign. */
export interface LaneSegment {
  start: Date;
  end: Date;
  signIndex: number;
  sign: SignName;
}

/** Options for {@link signLanes}. */
export interface LaneOptions {
  /** Number of equal sampling intervals across the range (≥ 1). */
  samples: number;
  system: LaneSystem;
  nodeType?: NodeType;
  /** Bisect sign changes to the hour (use when zoomed in); otherwise edges sit mid-interval. */
  refine?: boolean;
}

/** Longitude of a lane body at an instant in the chosen zodiac. */
export function laneLongitude(body: LaneBody, date: Date, system: LaneSystem, nodeType: NodeType = 'mean'): number {
  const tropical =
    body === 'Rahu' ? rahuLongitude(date, nodeType) : body === 'Ketu' ? ketuFromRahu(rahuLongitude(date, nodeType)) : tropicalLongitude(body, date);
  return system === 'sidereal' ? toSidereal(tropical, lahiriAyanamsa(date)) : tropical;
}

/**
 * Sign segments of a body across [start, end], found by sampling `samples` equal intervals. A body that enters and
 * leaves a sign within one interval (e.g. a brief retrograde re-entry at coarse zoom) can be missed; use
 * {@link laneResolvable} to decide whether a lane is meaningful at a sampling interval.
 */
export function signLanes(body: LaneBody, start: Date, end: Date, options: LaneOptions): LaneSegment[] {
  const t0 = start.getTime();
  const t1 = end.getTime();
  if (!(t1 > t0)) throw new RangeError('Lane range end must be after start');
  if (!Number.isInteger(options.samples) || options.samples < 1) throw new RangeError('Samples must be a positive integer');
  const signAt = (t: number): number => signIndex(laneLongitude(body, new Date(t), options.system, options.nodeType));
  const step = (t1 - t0) / options.samples;
  const edges: { at: number; sign: number }[] = [{ at: t0, sign: signAt(t0) }];
  let prevT = t0;
  let prevSign = edges[0]?.sign ?? 0;
  for (let i = 1; i <= options.samples; i += 1) {
    const t = i === options.samples ? t1 : t0 + i * step;
    const s = signAt(t);
    if (s !== prevSign) {
      const from = prevSign;
      const tolerance = Math.min(HOUR_MS / 2, step / 4);
      const at = options.refine ? bisectTime(prevT, t, (x) => signAt(x) !== from, tolerance) : (prevT + t) / 2;
      if (at < t1) edges.push({ at, sign: s });
    }
    prevT = t;
    prevSign = s;
  }
  return edges.map((e, i) => ({
    start: new Date(e.at),
    end: new Date(edges[i + 1]?.at ?? t1),
    signIndex: e.sign,
    sign: signNameOf(e.sign),
  }));
}

/**
 * Shortest typical stay of a body in one sign during direct motion, in days (used only to decide lane visibility).
 * Brief retrograde re-entries can be shorter and may still be missed at coarse zoom.
 */
export const MIN_SIGN_STAY_DAYS: Record<LaneBody, number> = {
  Sun: 29,
  Moon: 1.9,
  Mercury: 14,
  Venus: 23,
  Mars: 37,
  Jupiter: 180,
  Saturn: 450,
  Uranus: 2000,
  Neptune: 4000,
  Pluto: 4200,
  Rahu: 540,
  Ketu: 540,
};

/** Whether a lane sampled every `intervalMs` can show a body's sign changes (at least two samples per shortest stay). */
export function laneResolvable(body: LaneBody, intervalMs: number): boolean {
  return intervalMs <= (MIN_SIGN_STAY_DAYS[body] * MS_PER_DAY) / 2;
}
