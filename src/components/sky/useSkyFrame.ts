import { useMemo } from 'react';
import starsJson from '../../data/stars.json';
import { computeHouses } from '../../astro/houses';
import {
  eclipticLongitudesAt,
  eclipticOnHorizon,
  eclipticPointHorizontal,
  sunGeometricAltitude,
  horizontalNodes,
  horizontalPlanets,
  horizontalStars,
  moonIlluminatedFraction,
  moonPhaseAngle,
  parseStarCatalogue,
  twilightPhase,
  type BodyLongitude,
  type EclipticOnHorizon,
  type HorizontalPosition,
  type ObserverPlace,
  type ZodiacSystem,
} from '../../astro/sky';
import type { NodeType } from '../../astro/nodes';

const CATALOGUE = parseStarCatalogue(starsJson);

/** Longitude of a frame body in the chosen zodiac (0 if absent). */
export function frameLongitude(frame: SkyFrame, id: BodyLongitude['id'], zodiac: ZodiacSystem): number {
  const body = frame.bodyLongitudes.find((b) => b.id === id);
  if (!body) return 0;
  return zodiac === 'sidereal' ? body.sidereal : body.tropical;
}

/** Sign index of every body in a frame, in the chosen zodiac. */
export function frameSignIndices(frame: SkyFrame, zodiac: ZodiacSystem): { id: BodyLongitude['id']; signIndex: number }[] {
  return frame.bodyLongitudes.map((b) => ({ id: b.id, signIndex: Math.floor((((zodiac === 'sidereal' ? b.sidereal : b.tropical) % 360) + 360) % 360 / 30) }));
}

/** Converts a tropical longitude to the chosen zodiac using the frame's ayanamsa. */
export function frameZodiacLongitude(frame: SkyFrame, tropical: number, zodiac: ZodiacSystem): number {
  const lon = zodiac === 'sidereal' ? tropical - frame.ayanamsa : tropical;
  return ((lon % 360) + 360) % 360;
}

export interface SkyFrame {
  moment: Date;
  place: ObserverPlace;
  planets: ReturnType<typeof horizontalPlanets>;
  stars: ReturnType<typeof horizontalStars>;
  nodes: ReturnType<typeof horizontalNodes>;
  ecliptic: EclipticOnHorizon;
  sunAltitude: number;
  twilight: ReturnType<typeof twilightPhase>;
  moonPhaseDeg: number;
  moonLit: number;
  ascendantDeg: number;
  /** Where the ascendant (rising ecliptic point) sits on the horizon. */
  ascendantPosition: HorizontalPosition;
  /** Ecliptic longitudes of planets and nodes in both zodiacs. */
  bodyLongitudes: BodyLongitude[];
  ayanamsa: number;
  midheavenDeg: number;
  computeMs: number;
}

let lastDevTiming: number | null = null;

/** Last frame compute time in ms (dev build only). */
export function lastSkyFrameComputeMs(): number | null {
  return lastDevTiming;
}

/** Computes one sky frame (exported for tests; components use {@link useSkyFrame}). */
export function buildFrame(
  cursorMs: number,
  place: ObserverPlace,
  zodiac: ZodiacSystem,
  nodeType: NodeType,
  stepDeg: number,
): SkyFrame {
  const t0 = performance.now();
  const moment = new Date(cursorMs);
  const planets = horizontalPlanets(moment, place);
  const sun = planets.find((p) => p.id === 'Sun');
  const sunAltitude = sun?.position.altitude ?? -90;
  const ecliptic = eclipticOnHorizon(moment, place, zodiac, stepDeg);
  const houses = computeHouses(moment, place.latitude, place.longitude);
  const longitudes = eclipticLongitudesAt(moment, nodeType);
  const moonPhaseDeg = moonPhaseAngle(moment);
  const frame: SkyFrame = {
    moment,
    place,
    planets,
    stars: horizontalStars(moment, place, CATALOGUE),
    nodes: horizontalNodes(moment, place, nodeType),
    ecliptic,
    sunAltitude,
    twilight: twilightPhase(sunGeometricAltitude(moment, place)),
    moonPhaseDeg,
    moonLit: moonIlluminatedFraction(moonPhaseDeg),
    ascendantDeg: houses.ascendant,
    ascendantPosition: eclipticPointHorizontal(houses.ascendant, moment, place),
    midheavenDeg: houses.midheaven,
    bodyLongitudes: longitudes.bodies,
    ayanamsa: longitudes.ayanamsa,
    computeMs: 0,
  };
  const ms = performance.now() - t0;
  frame.computeMs = ms;
  if (import.meta.env.DEV) lastDevTiming = ms;
  return frame;
}

/** At most one sky computation per animation frame while `playing`. */
export function useSkyFrame(
  cursorMs: number,
  playing: boolean,
  place: ObserverPlace,
  zodiac: ZodiacSystem,
  nodeType: NodeType,
): SkyFrame {
  const stepDeg = playing ? 10 : 5;
  // One computation per distinct input set; the cursor changes at most once per animation frame.
  return useMemo(() => buildFrame(cursorMs, place, zodiac, nodeType, stepDeg), [cursorMs, place, zodiac, nodeType, stepDeg]);
}