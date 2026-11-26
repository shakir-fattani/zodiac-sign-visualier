/** Narrow DeviceOrientation fields used for compass heading (no `any`). */
export interface OrientationHeadingFields {
  alpha: number | null;
  webkitCompassHeading?: number;
  absolute?: boolean;
}

/** Maps a device-orientation sample and screen angle to true-north heading in degrees. */
export function headingFromEvent(event: OrientationHeadingFields, screenAngleDeg: number): number | null {
  if (typeof event.webkitCompassHeading === 'number' && Number.isFinite(event.webkitCompassHeading)) {
    return norm360(event.webkitCompassHeading);
  }
  if (event.alpha === null || !Number.isFinite(event.alpha)) return null;
  const base = norm360(360 - event.alpha);
  return norm360(base - screenAngleDeg);
}

function norm360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}