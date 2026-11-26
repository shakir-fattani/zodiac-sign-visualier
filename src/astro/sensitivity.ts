import { bisectTime, signIndex, signNameOf, toSignPosition, type SignName, type SignPosition } from './angles';
import { lahiriAyanamsa } from './ayanamsa';
import { computeHouses } from './houses';
import { localTimeOf, siderealAscendantAt, type BirthInput, validateBirthInput } from './chart';
import { tropicalLongitude } from './planets';
import { formatLocal, resolveLocalTime } from './time';
import { NAKSHATRA_SPAN_DEG, nakshatraOf, NAKSHATRAS, toSidereal } from './vedic';

/** Within this many degrees of a sign boundary the ascendant or Moon is flagged. */
export const SIGN_BOUNDARY_THRESHOLD_DEG = 3;
/** Within this many degrees of a nakshatra boundary the Moon is flagged. */
export const NAKSHATRA_BOUNDARY_THRESHOLD_DEG = 1;
/** Default sampling step for time-range tables. */
export const RANGE_STEP_MINUTES = 15;

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const ASC_SEARCH = { stepMs: 5 * MINUTE_MS, limitMs: 3 * HOUR_MS };
const MOON_SEARCH = { stepMs: HOUR_MS, limitMs: 24 * HOUR_MS };

/** A chart point checked for boundary sensitivity. */
export type SensitivePoint = 'western-ascendant' | 'vedic-lagna' | 'western-moon' | 'vedic-moon' | 'moon-nakshatra';

/** A boundary-sensitivity note for one chart point. */
export interface BoundaryNote {
  point: SensitivePoint;
  /** Degrees between the point and the nearest boundary. */
  distanceDeg: number;
  /** Whether the change happens with an earlier or a later birth time. */
  direction: 'earlier' | 'later';
  /** Label of the current division (sign or nakshatra name). */
  current: string;
  /** Label of the neighbouring division. */
  next: string;
  /** Birth instant at which the point would change, or null if not found within the search limit. */
  changeAt: Date | null;
  /** `changeAt` as local `yyyy-MM-dd HH:mm`, or null. */
  changeAtLocal: string | null;
}

interface PointSpec {
  point: SensitivePoint;
  /** Longitude of the point at an instant. */
  longitudeAt: (t: Date) => number;
  span: number;
  threshold: number;
  search: { stepMs: number; limitMs: number };
  label: (divisionIndex: number) => string;
}

function moonSidereal(t: Date): number {
  return toSidereal(tropicalLongitude('Moon', t), lahiriAyanamsa(t));
}

function pointSpecs(lat: number, lon: number): PointSpec[] {
  const signLabel = (i: number): SignName => signNameOf(i);
  return [
    { point: 'western-ascendant', longitudeAt: (t) => computeHouses(t, lat, lon, 'whole-sign').ascendant, span: 30, threshold: SIGN_BOUNDARY_THRESHOLD_DEG, search: ASC_SEARCH, label: signLabel },
    { point: 'vedic-lagna', longitudeAt: (t) => siderealAscendantAt(t, lat, lon), span: 30, threshold: SIGN_BOUNDARY_THRESHOLD_DEG, search: ASC_SEARCH, label: signLabel },
    { point: 'western-moon', longitudeAt: (t) => tropicalLongitude('Moon', t), span: 30, threshold: SIGN_BOUNDARY_THRESHOLD_DEG, search: MOON_SEARCH, label: signLabel },
    { point: 'vedic-moon', longitudeAt: moonSidereal, span: 30, threshold: SIGN_BOUNDARY_THRESHOLD_DEG, search: MOON_SEARCH, label: signLabel },
    { point: 'moon-nakshatra', longitudeAt: moonSidereal, span: NAKSHATRA_SPAN_DEG, threshold: NAKSHATRA_BOUNDARY_THRESHOLD_DEG, search: MOON_SEARCH, label: (i) => NAKSHATRAS[((i % 27) + 27) % 27] ?? '' },
  ];
}

/**
 * Searches from `birth` in `direction` for the first instant at which the point leaves its current division,
 * bisecting to the minute. Returns null when nothing changes within the search limit.
 */
function findDivisionChange(spec: PointSpec, birth: Date, direction: 1 | -1): Date | null {
  const division = (t: number): number => Math.floor(spec.longitudeAt(new Date(t)) / spec.span);
  const start = birth.getTime();
  const original = division(start);
  for (let offset = spec.search.stepMs; offset <= spec.search.limitMs; offset += spec.search.stepMs) {
    const t = start + direction * offset;
    if (division(t) === original) continue;
    const prev = start + direction * (offset - spec.search.stepMs);
    const lo = Math.min(prev, t);
    const hi = Math.max(prev, t);
    const changed = (x: number): boolean => (direction === 1 ? division(x) !== original : division(x) === original);
    const edge = bisectTime(lo, hi, changed, MINUTE_MS / 2);
    return new Date(direction === 1 ? edge : edge - MINUTE_MS / 2);
  }
  return null;
}

/** Boundary-sensitivity notes for the ascendant/Lagna, Moon sign and Moon nakshatra of a birth input. */
export function boundarySensitivity(input: BirthInput): BoundaryNote[] {
  validateBirthInput(input);
  const { utc } = resolveLocalTime(localTimeOf(input), input.zone);
  return pointSpecs(input.latitude, input.longitude).flatMap((spec): BoundaryNote[] => {
    const lon = spec.longitudeAt(utc);
    const within = lon % spec.span;
    const toEnd = spec.span - within;
    const distance = Math.min(within, toEnd);
    if (distance >= spec.threshold) return [];
    const idx = Math.floor(lon / spec.span);
    const direction = toEnd < within ? 'later' : 'earlier';
    const changeAt = findDivisionChange(spec, utc, direction === 'later' ? 1 : -1);
    return [
      {
        point: spec.point,
        distanceDeg: distance,
        direction,
        current: spec.label(idx),
        next: spec.label(direction === 'later' ? idx + 1 : idx - 1),
        changeAt,
        changeAtLocal: changeAt ? formatLocal(changeAt, input.zone) : null,
      },
    ];
  });
}

/** One row of the time-range ascendant table. */
export interface RangeRow {
  /** Local `HH:mm`. */
  localTime: string;
  utc: Date;
  westernAscendant: SignPosition;
  vedicLagna: SignPosition;
  moonTropicalSign: SignName;
  moonSiderealSign: SignName;
  moonNakshatra: string;
}

/** A local time-of-day as minutes since midnight. */
export interface TimeOfDay {
  hour: number;
  minute: number;
}

/** Samples ascendant, Lagna and Moon across a local time range on the birth date (inclusive), every `stepMinutes`. */
export function ascendantRangeTable(input: BirthInput, from: TimeOfDay, to: TimeOfDay, stepMinutes = RANGE_STEP_MINUTES): RangeRow[] {
  validateBirthInput(input);
  if (!Number.isInteger(stepMinutes) || stepMinutes <= 0) throw new RangeError('Step must be a positive integer of minutes');
  const startMin = from.hour * 60 + from.minute;
  const endMin = to.hour * 60 + to.minute;
  if (endMin < startMin) throw new RangeError('Range end must be after range start');
  const rows: RangeRow[] = [];
  for (let m = startMin; m <= endMin; m += stepMinutes) {
    const hour = Math.floor(m / 60);
    const minute = m % 60;
    const { utc } = resolveLocalTime({ ...input.date, hour, minute }, input.zone);
    const moonTrop = tropicalLongitude('Moon', utc);
    const moonSid = toSidereal(moonTrop, lahiriAyanamsa(utc));
    rows.push({
      localTime: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      utc,
      westernAscendant: toSignPosition(computeHouses(utc, input.latitude, input.longitude, 'whole-sign').ascendant),
      vedicLagna: toSignPosition(siderealAscendantAt(utc, input.latitude, input.longitude)),
      moonTropicalSign: signNameOf(signIndex(moonTrop)),
      moonSiderealSign: signNameOf(signIndex(moonSid)),
      moonNakshatra: nakshatraOf(moonSid).name,
    });
  }
  return rows;
}

/** A sign change of the Vedic Lagna within a time range. */
export interface LagnaChange {
  from: SignName;
  to: SignName;
  at: Date;
  atLocal: string;
}

/** Exact (to the minute) Vedic Lagna sign changes between consecutive rows of a range table. */
export function lagnaChanges(input: BirthInput, rows: readonly RangeRow[]): LagnaChange[] {
  const changes: LagnaChange[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const a = rows[i - 1];
    const b = rows[i];
    if (!a || !b || a.vedicLagna.signIndex === b.vedicLagna.signIndex) continue;
    const at = bisectTime(
      a.utc.getTime(),
      b.utc.getTime(),
      (t) => signIndex(siderealAscendantAt(new Date(t), input.latitude, input.longitude)) !== a.vedicLagna.signIndex,
      MINUTE_MS / 2,
    );
    changes.push({ from: a.vedicLagna.sign, to: b.vedicLagna.sign, at: new Date(at), atLocal: formatLocal(new Date(at), input.zone) });
  }
  return changes;
}

