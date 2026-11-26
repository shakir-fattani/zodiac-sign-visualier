import { DateTime } from 'luxon';
import tzlookup from 'tz-lookup';
import { MakeTime, SiderealTime } from 'astronomy-engine';
import { norm360 } from './angles';

/** Julian Day of the Unix epoch (1970-01-01T00:00Z). */
const JD_UNIX_EPOCH = 2440587.5;
/** Julian Day of J2000.0 (2000-01-01T12:00 TT). */
export const JD_J2000 = 2451545.0;
const MS_PER_DAY = 86_400_000;

/** A wall-clock date and time with no zone attached. */
export interface LocalDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

/** How a local time was resolved against its zone's rules. */
export type TimeResolution = 'exact' | 'dst-gap-shifted' | 'dst-ambiguous-earlier';

/** A local time resolved to an absolute instant. */
export interface ResolvedTime {
  /** The absolute instant. */
  utc: Date;
  /** IANA zone used. */
  zone: string;
  /** UTC offset (minutes east of Greenwich) in effect at that instant. */
  offsetMinutes: number;
  /** Julian Day (UT). */
  jdUT: number;
  /** Julian Day (TT), using ΔT from astronomy-engine. */
  jdTT: number;
  /** Whether the wall time existed / was unique in that zone. */
  resolution: TimeResolution;
}

/** Returns the IANA time zone for a latitude/longitude. Throws on invalid coordinates. */
export function zoneForLocation(lat: number, lon: number): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    throw new RangeError(`Invalid coordinates: ${lat}, ${lon}`);
  }
  return tzlookup(lat, lon);
}

/** Julian Day (UT) of an instant. */
export function julianDayUT(date: Date): number {
  return date.getTime() / MS_PER_DAY + JD_UNIX_EPOCH;
}

/** Julian Day (TT) of an instant (UT + ΔT). */
export function julianDayTT(date: Date): number {
  return MakeTime(date).tt + JD_J2000;
}

/** Julian centuries of TT since J2000.0. */
export function centuriesTT(date: Date): number {
  return (julianDayTT(date) - JD_J2000) / 36525;
}

/**
 * Converts a wall-clock time in an IANA zone to an absolute instant using historical tz rules
 * (DST and past offset changes). Gap times are shifted forward; ambiguous times take the earlier offset.
 */
export function resolveLocalTime(local: LocalDateTime, zone: string): ResolvedTime {
  const dt = DateTime.fromObject(
    { year: local.year, month: local.month, day: local.day, hour: local.hour, minute: local.minute },
    { zone },
  );
  if (!dt.isValid) {
    throw new RangeError(`Invalid local time or zone: ${dt.invalidExplanation ?? dt.invalidReason ?? 'unknown'}`);
  }
  const shifted = dt.hour !== local.hour || dt.minute !== local.minute || dt.day !== local.day;
  const offsets = dt.getPossibleOffsets();
  const earliest = offsets.reduce((a, b) => (a.toMillis() <= b.toMillis() ? a : b), dt);
  const chosen = offsets.length > 1 ? earliest : dt;
  const utc = new Date(chosen.toMillis());
  const resolution: TimeResolution = shifted ? 'dst-gap-shifted' : offsets.length > 1 ? 'dst-ambiguous-earlier' : 'exact';
  return {
    utc,
    zone,
    offsetMinutes: chosen.offset,
    jdUT: julianDayUT(utc),
    jdTT: julianDayTT(utc),
    resolution,
  };
}

/** Formats an instant as local `yyyy-MM-dd HH:mm` in a zone. */
export function formatLocal(date: Date, zone: string): string {
  return DateTime.fromMillis(date.getTime(), { zone }).toFormat('yyyy-MM-dd HH:mm');
}

/** Greenwich apparent sidereal time in degrees [0, 360). */
export function greenwichSiderealDeg(date: Date): number {
  return norm360(SiderealTime(date) * 15);
}

/** Local apparent sidereal time in degrees [0, 360) — equal to the RAMC. East longitudes are positive. */
export function localSiderealDeg(date: Date, longitude: number): number {
  return norm360(greenwichSiderealDeg(date) + longitude);
}
