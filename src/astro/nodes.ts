import { GeoMoonState, RotateState, Rotation_EQJ_ECT } from 'astronomy-engine';
import { norm360, toDeg } from './angles';
import { centuriesTT } from './time';

/** Which lunar node model to use. */
export type NodeType = 'mean' | 'true';

/**
 * Mean longitude of the Moon's ascending node (Rahu), tropical, in degrees.
 * Meeus, *Astronomical Algorithms* 2nd ed., eq. 47.7.
 */
export function meanNodeLongitude(date: Date): number {
  const t = centuriesTT(date);
  return norm360(125.0445479 - 1934.1362891 * t + 0.0020754 * t * t + (t * t * t) / 467441 - (t * t * t * t) / 60616000);
}

/**
 * True (osculating) ascending node of the Moon, tropical, in degrees: the node of the plane defined by the
 * Moon's instantaneous geocentric position and velocity on the true ecliptic of date.
 */
export function trueNodeLongitude(date: Date): number {
  const s = RotateState(Rotation_EQJ_ECT(date), GeoMoonState(date));
  const hx = s.y * s.vz - s.z * s.vy;
  const hy = s.z * s.vx - s.x * s.vz;
  return norm360(toDeg(Math.atan2(hx, -hy)));
}

/** Rahu (ascending node) tropical longitude for the chosen node model. */
export function rahuLongitude(date: Date, nodeType: NodeType = 'mean'): number {
  return nodeType === 'true' ? trueNodeLongitude(date) : meanNodeLongitude(date);
}

/** Ketu (descending node) = Rahu + 180°. */
export function ketuFromRahu(rahu: number): number {
  return norm360(rahu + 180);
}
