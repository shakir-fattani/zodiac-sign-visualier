import { useMemo } from 'react';
import { resolveWallTime, zoneForLocation, type TimeResolution } from '../astro/zone';
import { formatUtcOffset } from '../lib/offset';
import { localWallTimeFromFields, type BirthFormFields } from '../lib/birthInput';

/** Zone and UTC offset preview for the form's current place and time. */
export interface PlaceResolution {
  zone: string;
  offsetLabel: string;
  resolution: TimeResolution;
}

const NO_OFFSET = '—';

/** Resolves the IANA zone and offset for the form fields; null while coordinates are missing or invalid. */
export function usePlaceResolution(fields: BirthFormFields): PlaceResolution | null {
  return useMemo(() => {
    const lat = Number(fields.latitude);
    const lon = Number(fields.longitude);
    if (fields.latitude.trim() === '' || fields.longitude.trim() === '') return null;
    let zone: string;
    try {
      zone = fields.zone.trim() || zoneForLocation(lat, lon);
    } catch {
      return null; // out-of-range coordinates: the form shows its own validation error
    }
    const wall = localWallTimeFromFields(fields);
    if (!wall) return { zone, offsetLabel: NO_OFFSET, resolution: 'exact' };
    try {
      const resolved = resolveWallTime(wall, zone);
      return { zone, offsetLabel: formatUtcOffset(resolved.offsetMinutes), resolution: resolved.resolution };
    } catch {
      return { zone, offsetLabel: NO_OFFSET, resolution: 'exact' };
    }
  }, [fields]);
}
