import {
  Body,
  CombineRotation,
  Equator,
  Horizon,
  HorizonFromVector,
  MakeTime,
  MoonPhase,
  Observer,
  RotateVector,
  Rotation_ECT_EQD,
  Rotation_EQD_HOR,
  Rotation_EQJ_ECT,
  Rotation_EQJ_HOR,
  SphereFromVector,
  Spherical,
  VectorFromSphere,
  type RotationMatrix,
} from 'astronomy-engine';
import { norm360, signNameOf, type SignName } from './angles';
import { lahiriAyanamsa } from './ayanamsa';
import { ketuFromRahu, rahuLongitude, type NodeType } from './nodes';
import { PLANETS, tropicalLongitude, type PlanetId } from './planets';
import { toSidereal } from './vedic';

/** Atmospheric refraction model passed to astronomy-engine. */
const REFRACTION = 'normal';
/** Light-years; any large value works for direction-only star vectors. */
const STAR_DISTANCE = 1000;

/** A place on Earth. */
export interface ObserverPlace {
  latitude: number;
  longitude: number;
  /** Metres above sea level (default 0). */
  elevation?: number;
}

/** Apparent horizontal position. */
export interface HorizontalPosition {
  /** Degrees clockwise from true north, [0, 360). */
  azimuth: number;
  /** Degrees above the horizon (refraction included), −90…90. */
  altitude: number;
}

/** A star from `src/data/stars.json`. */
export interface CatalogueStar {
  id: string;
  name: string;
  designation: string;
  /** J2000 right ascension, hours. */
  raHours: number;
  /** J2000 declination, degrees. */
  decDeg: number;
  /** Visual magnitude. */
  mag: number;
  bright: boolean;
  /** Nakshatra index (0 = Ashwini) when this is a yogatara. */
  yogataraOf?: number;
  alternatives?: string;
}

/** Zodiac for ecliptic sign marks. */
export type ZodiacSystem = 'tropical' | 'sidereal';

const BODY_OF: Record<PlanetId, Body> = {
  Sun: Body.Sun,
  Moon: Body.Moon,
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
  Uranus: Body.Uranus,
  Neptune: Body.Neptune,
  Pluto: Body.Pluto,
};

function observerOf(place: ObserverPlace): Observer {
  return new Observer(place.latitude, place.longitude, place.elevation ?? 0);
}

function fromSpherical(s: Spherical): HorizontalPosition {
  return { azimuth: norm360(s.lon), altitude: s.lat };
}

/** Topocentric apparent azimuth/altitude of a planet (aberration, nutation and refraction included). */
export function planetHorizontal(id: PlanetId, moment: Date, place: ObserverPlace): HorizontalPosition {
  const obs = observerOf(place);
  const eq = Equator(BODY_OF[id], moment, obs, true, true);
  const hor = Horizon(moment, obs, eq.ra, eq.dec, REFRACTION);
  return { azimuth: norm360(hor.azimuth), altitude: hor.altitude };
}

/** Horizontal positions of the Sun through Pluto. */
export function horizontalPlanets(moment: Date, place: ObserverPlace): { id: PlanetId; position: HorizontalPosition }[] {
  return PLANETS.map((id) => ({ id, position: planetHorizontal(id, moment, place) }));
}

/** Validates untrusted star JSON at the boundary; drops malformed entries. */
export function parseStarCatalogue(raw: unknown): CatalogueStar[] {
  const list = typeof raw === 'object' && raw !== null && 'stars' in raw ? (raw as { stars: unknown }).stars : null;
  if (!Array.isArray(list)) throw new TypeError('Star catalogue must have a stars array');
  return list.filter((s): s is CatalogueStar => {
    if (typeof s !== 'object' || s === null) return false;
    const o = s as Record<string, unknown>;
    const finite = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);
    return (
      typeof o.id === 'string' && typeof o.name === 'string' && typeof o.designation === 'string' && typeof o.bright === 'boolean' &&
      finite(o.raHours) && finite(o.decDeg) && finite(o.mag) &&
      (o.yogataraOf === undefined || (Number.isInteger(o.yogataraOf) && (o.yogataraOf as number) >= 0 && (o.yogataraOf as number) < 27))
    );
  });
}

function starVectorJ2000(star: CatalogueStar, moment: Date) {
  return VectorFromSphere(new Spherical(star.decDeg, star.raHours * 15, STAR_DISTANCE), MakeTime(moment));
}

/** Horizontal positions of catalogue stars (J2000 → horizon with precession, nutation and refraction). */
export function horizontalStars(moment: Date, place: ObserverPlace, stars: readonly CatalogueStar[]): { star: CatalogueStar; position: HorizontalPosition }[] {
  const rot = Rotation_EQJ_HOR(moment, observerOf(place));
  return stars.map((star) => ({ star, position: fromSpherical(HorizonFromVector(RotateVector(rot, starVectorJ2000(star, moment)), REFRACTION)) }));
}

/** Ecliptic longitude (true ecliptic of date) of a star, tropical or sidereal. */
export function starEclipticLongitude(star: CatalogueStar, moment: Date, system: ZodiacSystem): number {
  const ect = SphereFromVector(RotateVector(Rotation_EQJ_ECT(moment), starVectorJ2000(star, moment)));
  const tropical = norm360(ect.lon);
  return system === 'sidereal' ? toSidereal(tropical, lahiriAyanamsa(moment)) : tropical;
}

function eclipticToHorizon(moment: Date, place: ObserverPlace): RotationMatrix {
  return CombineRotation(Rotation_ECT_EQD(moment), Rotation_EQD_HOR(moment, observerOf(place)));
}

/**
 * Horizontal position of a point on the true ecliptic of date at tropical `longitude`.
 * `refraction` false gives the geometric position (used to locate the ascendant exactly).
 */
export function eclipticPointHorizontal(longitude: number, moment: Date, place: ObserverPlace, refraction = true): HorizontalPosition {
  return eclipticPointWith(eclipticToHorizon(moment, place), longitude, moment, refraction);
}

function eclipticPointWith(rot: RotationMatrix, longitude: number, moment: Date, refraction: boolean): HorizontalPosition {
  const vec = VectorFromSphere(new Spherical(0, longitude, 1), MakeTime(moment));
  return fromSpherical(HorizonFromVector(RotateVector(rot, vec), refraction ? REFRACTION : ''));
}

/** A sign boundary marked on the ecliptic arc. */
export interface EclipticMark {
  /** Sign that starts at this boundary. */
  sign: SignName;
  signIndex: number;
  /** Tropical longitude of the boundary. */
  tropicalLongitude: number;
  position: HorizontalPosition;
}

/** The ecliptic as seen from a place: a polyline every `stepDeg` plus the 12 sign boundaries in the chosen zodiac. */
export interface EclipticOnHorizon {
  points: { longitude: number; position: HorizontalPosition }[];
  boundaries: EclipticMark[];
}

/** Samples the ecliptic on the horizon and marks the sign boundaries (sidereal boundaries are shifted by the ayanamsa). */
export function eclipticOnHorizon(moment: Date, place: ObserverPlace, system: ZodiacSystem, stepDeg = 5): EclipticOnHorizon {
  if (!(stepDeg > 0 && stepDeg <= 30)) throw new RangeError('stepDeg must be in (0, 30]');
  const offset = system === 'sidereal' ? lahiriAyanamsa(moment) : 0;
  const rot = eclipticToHorizon(moment, place); // one rotation for every point
  const count = Math.round(360 / stepDeg);
  const points = Array.from({ length: count + 1 }, (_, i) => {
    const longitude = norm360(i * stepDeg);
    return { longitude, position: eclipticPointWith(rot, longitude, moment, true) };
  });
  const boundaries = Array.from({ length: 12 }, (_, i) => {
    const tropicalLongitude = norm360(i * 30 + offset);
    return { sign: signNameOf(i), signIndex: i, tropicalLongitude, position: eclipticPointWith(rot, tropicalLongitude, moment, true) };
  });
  return { points, boundaries };
}

/** Horizontal positions of Rahu and Ketu (points on the ecliptic). */
export function horizontalNodes(moment: Date, place: ObserverPlace, nodeType: NodeType = 'mean'): { id: 'Rahu' | 'Ketu'; position: HorizontalPosition }[] {
  const rahu = rahuLongitude(moment, nodeType);
  return [
    { id: 'Rahu', position: eclipticPointHorizontal(rahu, moment, place) },
    { id: 'Ketu', position: eclipticPointHorizontal(ketuFromRahu(rahu), moment, place) },
  ];
}

/** Sky brightness phase from the Sun's altitude. */
export type TwilightPhase = 'day' | 'civil' | 'nautical' | 'astronomical' | 'night';

/**
 * Classifies the Sun's GEOMETRIC (unrefracted) centre altitude — see {@link sunGeometricAltitude}:
 * day ≥ −0.833° (sunrise/sunset: semi-diameter + standard refraction), civil ≥ −6°, nautical ≥ −12°, astronomical ≥ −18°.
 */
export function twilightPhase(sunAltitude: number): TwilightPhase {
  if (sunAltitude >= -0.833) return 'day';
  if (sunAltitude >= -6) return 'civil';
  if (sunAltitude >= -12) return 'nautical';
  if (sunAltitude >= -18) return 'astronomical';
  return 'night';
}

/** Moon phase angle in degrees (0 = new, 90 = first quarter, 180 = full, 270 = last quarter). */
export function moonPhaseAngle(moment: Date): number {
  return MoonPhase(moment);
}

/** Fraction of the Moon's disc lit (0–1) for a phase angle. */
export function moonIlluminatedFraction(phaseAngle: number): number {
  return (1 - Math.cos((phaseAngle * Math.PI) / 180)) / 2;
}

/** Ecliptic longitude of a body in both zodiacs. */
export interface BodyLongitude {
  id: PlanetId | 'Rahu' | 'Ketu';
  tropical: number;
  sidereal: number;
}

/** Tropical and sidereal ecliptic longitudes of Sun–Pluto and Rahu/Ketu at a moment (one ayanamsa evaluation). */
export function eclipticLongitudesAt(moment: Date, nodeType: NodeType = 'mean'): { ayanamsa: number; bodies: BodyLongitude[] } {
  const ayanamsa = lahiriAyanamsa(moment);
  const rahu = rahuLongitude(moment, nodeType);
  const tropical: { id: BodyLongitude['id']; lon: number }[] = [
    ...PLANETS.map((id) => ({ id, lon: tropicalLongitude(id, moment) })),
    { id: 'Rahu', lon: rahu },
    { id: 'Ketu', lon: ketuFromRahu(rahu) },
  ];
  return { ayanamsa, bodies: tropical.map(({ id, lon }) => ({ id, tropical: lon, sidereal: toSidereal(lon, ayanamsa) })) };
}

/** The Sun's geometric (unrefracted) topocentric altitude, the input {@link twilightPhase} expects. */
export function sunGeometricAltitude(moment: Date, place: ObserverPlace): number {
  const obs = observerOf(place);
  const eq = Equator(Body.Sun, moment, obs, true, true);
  return Horizon(moment, obs, eq.ra, eq.dec).altitude;
}
