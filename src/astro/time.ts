import { DateTime } from 'luxon';
import { MakeTime, SiderealTime } from 'astronomy-engine';
import { norm360 } from './angles';
import { resolveWallTime, type LocalDateTime, type TimeResolution } from './zone';

export { zoneForLocation, type LocalDateTime, type TimeResolution } from './zone';

/** Julian Day of the Unix epoch (1970-01-01T00:00Z). */
const JD_UNIX_EPOCH = 2440587.5;
/** Julian Day of J2000.0 (2000-01-01T12:00 TT). */
export const JD_J2000 = 2451545.0;
const MS_PER_DAY = 86_400_000;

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
  const wall = resolveWallTime(local, zone);
  const utc = new Date(wall.epochMs);
  return {
    utc,
    zone,
    offsetMinutes: wall.offsetMinutes,
    jdUT: julianDayUT(utc),
    jdTT: julianDayTT(utc),
    resolution: wall.resolution,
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
