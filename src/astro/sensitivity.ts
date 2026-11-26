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
  /** Label of the division the point moves into at `changeAt` (may not be adjacent at polar latitudes). */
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

/** The nearest-in-time division change of a point around a birth instant. */
interface DivisionChange {
  at: Date;
  direction: 'earlier' | 'later';
  nextDivision: number;
}

/**
 * Searches outward from `birth` in both directions at once for the nearest instant at which the point leaves its
 * current division, then bisects to the minute. Searching both ways matters because the ascendant can move backwards
 * in longitude at polar latitudes. Returns null when nothing changes within the search limit.
 */
function findDivisionChange(spec: PointSpec, birth: Date): DivisionChange | null {
  const division = (t: number): number => Math.floor(spec.longitudeAt(new Date(t)) / spec.span);
  const start = birth.getTime();
  const original = division(start);
  for (let offset = spec.search.stepMs; offset <= spec.search.limitMs; offset += spec.search.stepMs) {
    const later = start + offset;
    if (division(later) !== original) {
      const edge = bisectTime(later - spec.search.stepMs, later, (x) => division(x) !== original, MINUTE_MS / 2);
      return { at: new Date(edge), direction: 'later', nextDivision: division(edge) };
    }
    const earlier = start - offset;
    if (division(earlier) !== original) {
      const edge = bisectTime(earlier, earlier + spec.search.stepMs, (x) => division(x) === original, MINUTE_MS / 2);
      const at = edge - MINUTE_MS / 2;
      return { at: new Date(at), direction: 'earlier', nextDivision: division(at) };
    }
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
    const distance = Math.min(within, spec.span - within);
    if (distance >= spec.threshold) return [];
    const idx = Math.floor(lon / spec.span);
    const change = findDivisionChange(spec, utc);
    // Without a found change, fall back to the geometrically nearest boundary (assumes forward motion).
    const nearerEnd = spec.span - within < within;
    return [
      {
        point: spec.point,
        distanceDeg: distance,
        direction: change?.direction ?? (nearerEnd ? 'later' : 'earlier'),
        current: spec.label(idx),
        next: spec.label(change?.nextDivision ?? (nearerEnd ? idx + 1 : idx - 1)),
        changeAt: change?.at ?? null,
        changeAtLocal: change ? formatLocal(change.at, input.zone) : null,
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

/**
 * Samples ascendant, Lagna and Moon across a local time range on the birth date, every `stepMinutes`, always
 * including the range end. Wall times that fall in a DST gap are skipped.
 */
export function ascendantRangeTable(input: BirthInput, from: TimeOfDay, to: TimeOfDay, stepMinutes = RANGE_STEP_MINUTES): RangeRow[] {
  validateBirthInput(input);
  if (!Number.isInteger(stepMinutes) || stepMinutes <= 0) throw new RangeError('Step must be a positive integer of minutes');
  const startMin = from.hour * 60 + from.minute;
  const endMin = to.hour * 60 + to.minute;
  if (endMin < startMin) throw new RangeError('Range end must be after range start');
  const minutes = Array.from({ length: Math.floor((endMin - startMin) / stepMinutes) + 1 }, (_, i) => startMin + i * stepMinutes);
  const samples = minutes[minutes.length - 1] === endMin ? minutes : [...minutes, endMin];
  const rows: RangeRow[] = [];
  for (const m of samples) {
    const hour = Math.floor(m / 60);
    const minute = m % 60;
    const resolved = resolveLocalTime({ ...input.date, hour, minute }, input.zone);
    // Wall times inside a DST gap do not exist; skip them rather than duplicating the shifted instant.
    if (resolved.resolution === 'dst-gap-shifted') continue;
    const { utc } = resolved;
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
    if (!a || !b || a.vedicLagna.signIndex === b.vedicLagna.signIndex || a.utc >= b.utc) continue;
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

