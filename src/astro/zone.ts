import { DateTime } from 'luxon';
import tzlookup from 'tz-lookup';

/**
 * Time-zone helpers that depend only on luxon and tz-lookup (no ephemeris), so the UI can resolve offsets on first
 * paint without loading astronomy-engine.
 */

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

/** A wall time resolved to an instant in a zone. */
export interface WallTimeResolution {
  /** The instant, ms since the Unix epoch. */
  epochMs: number;
  /** UTC offset (minutes east of Greenwich) in effect at that instant. */
  offsetMinutes: number;
  resolution: TimeResolution;
}

/** Returns the IANA time zone for a latitude/longitude. Throws a RangeError on invalid coordinates. */
export function zoneForLocation(lat: number, lon: number): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    throw new RangeError(`Invalid coordinates: ${lat}, ${lon}`);
  }
  return tzlookup(lat, lon);
}

/**
 * Resolves a wall-clock time in an IANA zone using historical tz rules (DST and past offset changes).
 * Gap times are shifted forward; ambiguous times take the earlier offset. Throws a RangeError when invalid.
 */
export function resolveWallTime(local: LocalDateTime, zone: string): WallTimeResolution {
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
  const resolution: TimeResolution = shifted ? 'dst-gap-shifted' : offsets.length > 1 ? 'dst-ambiguous-earlier' : 'exact';
  return { epochMs: chosen.toMillis(), offsetMinutes: chosen.offset, resolution };
}
