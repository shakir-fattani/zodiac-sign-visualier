import { JD_J2000, julianDayTT } from './time';

/** Lahiri ayanamsa (degrees) at the reference epoch, as defined by the Indian Calendar Reform Committee / Swiss Ephemeris. */
export const LAHIRI_AT_EPOCH_DEG = 23.245524743;
/** Reference epoch for Lahiri: 1956-03-21 00:00 TT. */
export const LAHIRI_EPOCH_JD = 2435553.5;

/** IAU 2006 general precession in longitude since J2000, in arcseconds, for T Julian centuries (TT). */
export function generalPrecessionArcsec(t: number): number {
  return 5028.796195 * t + 1.1054348 * t * t;
}

/** Lahiri (Chitrapaksha) ayanamsa in degrees for a Julian Day (TT). Mean value; nutation not included. */
export function lahiriAyanamsaJD(jdTT: number): number {
  const t = (jdTT - JD_J2000) / 36525;
  const t0 = (LAHIRI_EPOCH_JD - JD_J2000) / 36525;
  return LAHIRI_AT_EPOCH_DEG + (generalPrecessionArcsec(t) - generalPrecessionArcsec(t0)) / 3600;
}

/** Lahiri ayanamsa in degrees at an instant. */
export function lahiriAyanamsa(date: Date): number {
  return lahiriAyanamsaJD(julianDayTT(date));
}
