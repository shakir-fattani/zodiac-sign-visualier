import { NextGlobalSolarEclipse, NextLunarEclipse, SearchGlobalSolarEclipse, SearchLunarEclipse } from 'astronomy-engine';
import { DateTime } from 'luxon';
import { bisectTime, houseFromSign, signIndex, signNameOf, type SignName } from './angles';
import { lahiriAyanamsa } from './ayanamsa';
import { ketuFromRahu, rahuLongitude, type NodeType } from './nodes';
import { tropicalLongitude } from './planets';
import { toSidereal } from './vedic';

/** Bodies followed in the transit forecast. */
export const TRANSIT_BODIES = ['Sun', 'Mars', 'Jupiter', 'Saturn', 'Rahu', 'Ketu'] as const;
/** A transit body. */
export type TransitBody = (typeof TRANSIT_BODIES)[number];

/** Maximum forecast length in months. */
export const MAX_FORECAST_MONTHS = 12;
/** Default forecast length in months. */
export const DEFAULT_FORECAST_MONTHS = 4;
/** Day of month on which the second half begins. */
export const SECOND_HALF_START_DAY = 16;

/** Safety cap on eclipses per type in one search (a 12-month forecast has at most ~5 of each). */
const MAX_ECLIPSES_PER_TYPE = 50;
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/** Sidereal (Lahiri) longitude of a transit body at an instant. */
export function siderealTransitLongitude(body: TransitBody, date: Date, nodeType: NodeType = 'mean'): number {
  const ayan = lahiriAyanamsa(date);
  if (body === 'Rahu') return toSidereal(rahuLongitude(date, nodeType), ayan);
  if (body === 'Ketu') return toSidereal(ketuFromRahu(rahuLongitude(date, nodeType)), ayan);
  return toSidereal(tropicalLongitude(body, date), ayan);
}

/** A half-month forecast window. */
export interface HalfMonthWindow {
  year: number;
  month: number;
  half: 1 | 2;
  /** Inclusive start instant (local midnight on the 1st or 16th). */
  start: Date;
  /** Exclusive end instant. */
  end: Date;
}

/** Builds 2 × `months` half-month windows starting at the 1st of `startMonth` in `zone`. */
export function halfMonthWindows(startYear: number, startMonth: number, months: number, zone: string): HalfMonthWindow[] {
  if (!Number.isInteger(months) || months < 1 || months > MAX_FORECAST_MONTHS) {
    throw new RangeError(`Forecast length must be 1–${MAX_FORECAST_MONTHS} months`);
  }
  const first = DateTime.fromObject({ year: startYear, month: startMonth, day: 1 }, { zone });
  if (!first.isValid) throw new RangeError(`Invalid forecast start: ${first.invalidExplanation ?? 'unknown'}`);
  return Array.from({ length: months }, (_, i) => first.plus({ months: i })).flatMap((m): HalfMonthWindow[] => {
    const mid = m.set({ day: SECOND_HALF_START_DAY });
    const next = m.plus({ months: 1 });
    return [
      { year: m.year, month: m.month, half: 1, start: m.toJSDate(), end: mid.toJSDate() },
      { year: m.year, month: m.month, half: 2, start: mid.toJSDate(), end: next.toJSDate() },
    ];
  });
}

/** A sign change of a transit body. */
export interface Ingress {
  body: TransitBody;
  /** Instant of the change, accurate to within an hour. */
  at: Date;
  from: SignName;
  to: SignName;
}

/** Finds sign ingresses of `body` in [start, end) by daily sampling and bisection to the hour. */
export function findIngresses(body: TransitBody, start: Date, end: Date, nodeType: NodeType = 'mean'): Ingress[] {
  const signAt = (t: number): number => signIndex(siderealTransitLongitude(body, new Date(t), nodeType));
  const ingresses: Ingress[] = [];
  let prevT = start.getTime();
  let prevSign = signAt(prevT);
  while (prevT < end.getTime()) {
    const t = Math.min(prevT + DAY_MS, end.getTime());
    const s = signAt(t);
    if (s !== prevSign) {
      const from = prevSign;
      const at = bisectTime(prevT, t, (x) => signAt(x) !== from, HOUR_MS / 2);
      ingresses.push({ body, at: new Date(at), from: signNameOf(from), to: signNameOf(s) });
    }
    prevT = t;
    prevSign = s;
  }
  return ingresses;
}

/** Eclipse kinds as reported by astronomy-engine. */
export type EclipseKindName = 'penumbral' | 'partial' | 'annular' | 'total';

/** An eclipse inside a forecast window. */
export interface EclipseEvent {
  type: 'solar' | 'lunar';
  kind: EclipseKindName;
  /** Instant of greatest eclipse. */
  peak: Date;
  /** Sidereal longitude of the eclipsed body (Sun for solar, Moon for lunar). */
  siderealLongitude: number;
  sign: SignName;
}

function eclipseEvent(type: 'solar' | 'lunar', kind: string, peak: Date): EclipseEvent {
  const lon = toSidereal(tropicalLongitude(type === 'solar' ? 'Sun' : 'Moon', peak), lahiriAyanamsa(peak));
  return { type, kind: kind as EclipseKindName, peak, siderealLongitude: lon, sign: signNameOf(signIndex(lon)) };
}

/** All solar and lunar eclipses with peaks in [start, end), sorted by time. */
export function eclipsesBetween(start: Date, end: Date): EclipseEvent[] {
  const events: EclipseEvent[] = [];
  let last = -Infinity;
  for (let e = SearchGlobalSolarEclipse(start), n = 0; e.peak.date < end && n < MAX_ECLIPSES_PER_TYPE; e = NextGlobalSolarEclipse(e.peak), n += 1) {
    if (e.peak.date.getTime() <= last) break; // guard against a stuck search
    last = e.peak.date.getTime();
    events.push(eclipseEvent('solar', e.kind, e.peak.date));
  }
  last = -Infinity;
  for (let e = SearchLunarEclipse(start), n = 0; e.peak.date < end && n < MAX_ECLIPSES_PER_TYPE; e = NextLunarEclipse(e.peak), n += 1) {
    if (e.peak.date.getTime() <= last) break;
    last = e.peak.date.getTime();
    events.push(eclipseEvent('lunar', e.kind, e.peak.date));
  }
  return events.sort((a, b) => a.peak.getTime() - b.peak.getTime());
}

/** Sade Sati phase: Saturn in the 12th (rising), 1st (peak) or 2nd (setting) sign from the natal Moon. */
export type SadeSatiPhase = 'rising' | 'peak' | 'setting' | null;

/** Sade Sati phase for Saturn's sidereal sign index relative to the natal Moon's sign index. */
export function sadeSatiPhase(saturnSignIdx: number, natalMoonSignIdx: number): SadeSatiPhase {
  const house = houseFromSign(saturnSignIdx, natalMoonSignIdx);
  if (house === 12) return 'rising';
  if (house === 1) return 'peak';
  if (house === 2) return 'setting';
  return null;
}

/** Tone label of a window. */
export type Tone = 'supportive' | 'mixed' | 'challenging';

/** Tone-scoring rules (loaded from `interpretations.rules.json`). */
export interface ToneRules {
  lagnaWeight: number;
  moonWeight: number;
  favourable: Record<TransitBody, number[]>;
  unfavourable: Record<TransitBody, number[]>;
  slowPlanetMultiplier: Record<TransitBody, number>;
  eclipsePenalty: number;
  eclipseSensitiveHouses: number[];
  sadeSatiPenalty: Record<'rising' | 'peak' | 'setting', number>;
  thresholds: { supportive: number; challenging: number };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function isHouseList(v: unknown): v is number[] {
  return Array.isArray(v) && v.every((n) => Number.isInteger(n) && n >= 1 && n <= 12);
}
function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}
function bodyMap<T>(v: unknown, check: (x: unknown) => x is T, name: string): Record<TransitBody, T> {
  if (!isRecord(v)) throw new TypeError(`toneRules.${name} must be an object`);
  return Object.fromEntries(
    TRANSIT_BODIES.map((b) => {
      const value = v[b];
      if (!check(value)) throw new TypeError(`toneRules.${name}.${b} is invalid`);
      return [b, value];
    }),
  ) as Record<TransitBody, T>;
}
function num(v: unknown, name: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`toneRules.${name} must be a number`);
  return v;
}

/** Validates untrusted JSON as ToneRules; throws a TypeError naming the first bad field. */
export function parseToneRules(raw: unknown): ToneRules {
  if (!isRecord(raw)) throw new TypeError('toneRules must be an object');
  const sade = raw.sadeSatiPenalty;
  const thr = raw.thresholds;
  if (!isRecord(sade) || !isRecord(thr)) throw new TypeError('toneRules.sadeSatiPenalty/thresholds must be objects');
  if (!isHouseList(raw.eclipseSensitiveHouses)) throw new TypeError('toneRules.eclipseSensitiveHouses is invalid');
  const favourable = bodyMap(raw.favourable, isHouseList, 'favourable');
  const unfavourable = bodyMap(raw.unfavourable, isHouseList, 'unfavourable');
  TRANSIT_BODIES.forEach((b) => {
    if (favourable[b].some((h) => unfavourable[b].includes(h))) throw new TypeError(`toneRules: ${b} has a house that is both favourable and unfavourable`);
  });
  const thresholds = { supportive: num(thr.supportive, 'thresholds.supportive'), challenging: num(thr.challenging, 'thresholds.challenging') };
  if (thresholds.supportive <= thresholds.challenging) throw new TypeError('toneRules.thresholds.supportive must exceed challenging');
  return {
    lagnaWeight: num(raw.lagnaWeight, 'lagnaWeight'),
    moonWeight: num(raw.moonWeight, 'moonWeight'),
    favourable,
    unfavourable,
    slowPlanetMultiplier: bodyMap(raw.slowPlanetMultiplier, isFiniteNumber, 'slowPlanetMultiplier'),
    eclipsePenalty: num(raw.eclipsePenalty, 'eclipsePenalty'),
    eclipseSensitiveHouses: raw.eclipseSensitiveHouses,
    sadeSatiPenalty: { rising: num(sade.rising, 'sadeSatiPenalty.rising'), peak: num(sade.peak, 'sadeSatiPenalty.peak'), setting: num(sade.setting, 'sadeSatiPenalty.setting') },
    thresholds,
  };
}

/** A transit body's placement for a window. */
export interface TransitPlacement {
  body: TransitBody;
  siderealLongitude: number;
  sign: SignName;
  houseFromLagna: number;
  houseFromMoon: number;
}

/** An eclipse with its houses from Lagna and Moon. */
export interface WindowEclipse extends EclipseEvent {
  houseFromLagna: number;
  houseFromMoon: number;
}

/** Everything computed for one half-month window. */
export interface WindowForecast extends HalfMonthWindow {
  /** Placements at the window's start. */
  placements: TransitPlacement[];
  ingresses: Ingress[];
  eclipses: WindowEclipse[];
  /** Sade Sati phase at the window start. */
  sadeSati: SadeSatiPhase;
  /** Sade Sati phase at the window end, if Saturn changes sign inside the window. */
  sadeSatiAtEnd: SadeSatiPhase;
  score: number;
  tone: Tone;
}

/** Natal reference points the forecast is counted from. */
export interface NatalAnchors {
  lagnaSignIndex: number;
  moonSignIndex: number;
}

/** Forecast request. */
export interface ForecastRequest {
  natal: NatalAnchors;
  startYear: number;
  startMonth: number;
  months: number;
  zone: string;
  nodeType?: NodeType;
  rules: ToneRules;
}

function houseScore(body: TransitBody, house: number, rules: ToneRules): number {
  if (rules.favourable[body].includes(house)) return 1;
  if (rules.unfavourable[body].includes(house)) return -1;
  return 0;
}

/** Pure tone score for a window's placements, eclipses and Sade Sati state. */
export function scoreWindow(
  placements: readonly TransitPlacement[],
  eclipses: readonly WindowEclipse[],
  sadeSati: SadeSatiPhase,
  rules: ToneRules,
): { score: number; tone: Tone } {
  const planetScore = placements.reduce((sum, p) => {
    const raw = rules.moonWeight * houseScore(p.body, p.houseFromMoon, rules) + rules.lagnaWeight * houseScore(p.body, p.houseFromLagna, rules);
    return sum + raw * rules.slowPlanetMultiplier[p.body];
  }, 0);
  const eclipseScore = eclipses.reduce(
    (sum, e) =>
      sum +
      (rules.eclipseSensitiveHouses.includes(e.houseFromMoon) || rules.eclipseSensitiveHouses.includes(e.houseFromLagna) ? rules.eclipsePenalty : 0),
    0,
  );
  const sadeScore = sadeSati ? rules.sadeSatiPenalty[sadeSati] : 0;
  const score = Math.round((planetScore + eclipseScore + sadeScore) * 100) / 100;
  const tone: Tone = score >= rules.thresholds.supportive ? 'supportive' : score <= rules.thresholds.challenging ? 'challenging' : 'mixed';
  return { score, tone };
}

function placementsAt(date: Date, natal: NatalAnchors, nodeType: NodeType): TransitPlacement[] {
  return TRANSIT_BODIES.map((body) => {
    const lon = siderealTransitLongitude(body, date, nodeType);
    const idx = signIndex(lon);
    return {
      body,
      siderealLongitude: lon,
      sign: signNameOf(idx),
      houseFromLagna: houseFromSign(idx, natal.lagnaSignIndex),
      houseFromMoon: houseFromSign(idx, natal.moonSignIndex),
    };
  });
}

/** Computes the half-month transit forecast. */
export function computeForecast(req: ForecastRequest): WindowForecast[] {
  const nodeType = req.nodeType ?? 'mean';
  const windows = halfMonthWindows(req.startYear, req.startMonth, req.months, req.zone);
  const last = windows[windows.length - 1];
  const first = windows[0];
  const allEclipses = first && last ? eclipsesBetween(first.start, last.end) : [];
  return windows.map((w) => {
    const placements = placementsAt(w.start, req.natal, nodeType);
    const ingresses = TRANSIT_BODIES.flatMap((b) => findIngresses(b, w.start, w.end, nodeType)).sort((a, b) => a.at.getTime() - b.at.getTime());
    const eclipses = allEclipses
      .filter((e) => e.peak >= w.start && e.peak < w.end)
      .map((e) => ({
        ...e,
        houseFromLagna: houseFromSign(signIndex(e.siderealLongitude), req.natal.lagnaSignIndex),
        houseFromMoon: houseFromSign(signIndex(e.siderealLongitude), req.natal.moonSignIndex),
      }));
    const saturnStart = placements.find((p) => p.body === 'Saturn');
    const sadeSati = saturnStart ? sadeSatiPhase(signIndex(saturnStart.siderealLongitude), req.natal.moonSignIndex) : null;
    const saturnEnd = signIndex(siderealTransitLongitude('Saturn', new Date(w.end.getTime() - 1), nodeType));
    return { ...w, placements, ingresses, eclipses, sadeSati, sadeSatiAtEnd: sadeSatiPhase(saturnEnd, req.natal.moonSignIndex), ...scoreWindow(placements, eclipses, sadeSati, req.rules) };
  });
}
