import { houseFromSign, toSignPosition, type SignPosition } from './angles';
import { lahiriAyanamsa } from './ayanamsa';
import { computeHouses, houseOf, type HouseSystem } from './houses';
import { ketuFromRahu, rahuLongitude, rahuSpeed, type NodeType } from './nodes';
import { CLASSICAL_PLANETS, planetStates, PLANETS, type PlanetId } from './planets';
import { resolveLocalTime, type LocalDateTime, type ResolvedTime } from './time';
import { dignityOf, nakshatraOf, toSidereal, type Dignity, type NakshatraPosition } from './vedic';

/** Hour used when the birth time is unknown. */
export const UNKNOWN_TIME_HOUR = 12;

/** Birth data entered by the user. */
export interface BirthInput {
  date: { year: number; month: number; day: number };
  /** Omitted when the birth time is unknown (12:00 local is assumed). */
  time?: { hour: number; minute: number };
  latitude: number;
  longitude: number;
  /** IANA zone, e.g. `Asia/Karachi`. */
  zone: string;
  /** Lunar node model for Rahu/Ketu (default mean). */
  nodeType?: NodeType;
}

/** A Western chart point. */
export interface WesternPlanet extends SignPosition {
  id: PlanetId;
  speed: number;
  retrograde: boolean;
  /** Placidus (or fallback whole-sign) house. */
  house: number;
}

/** Bodies used in the Vedic chart. */
export type VedicBodyId = PlanetId | 'Rahu' | 'Ketu';

/** A Vedic chart point (sidereal). */
export interface VedicPlanet extends SignPosition {
  id: VedicBodyId;
  retrograde: boolean;
  /** Whole-sign house from the Lagna. */
  house: number;
  dignity: Dignity;
  nakshatra: NakshatraPosition;
}

/** Western (tropical) chart. */
export interface WesternChart {
  planets: WesternPlanet[];
  ascendant: SignPosition;
  midheaven: SignPosition;
  cusps: number[];
  houseSystem: HouseSystem;
  fellBackToWholeSign: boolean;
}

/** Vedic (sidereal, Lahiri) chart. */
export interface VedicChart {
  ayanamsa: number;
  nodeType: NodeType;
  lagna: SignPosition & { nakshatra: NakshatraPosition };
  planets: VedicPlanet[];
}

/** A full natal chart in both systems. */
export interface NatalChart {
  input: BirthInput;
  time: ResolvedTime;
  timeUnknown: boolean;
  western: WesternChart;
  vedic: VedicChart;
}

/** Validates birth input at the system boundary; throws a RangeError with a user-readable message. */
export function validateBirthInput(input: BirthInput): void {
  const { year, month, day } = input.date;
  if (!Number.isInteger(year) || year < 1000 || year > 3000) throw new RangeError('Year must be between 1000 and 3000');
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new RangeError('Month must be 1–12');
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new RangeError('Day must be 1–31');
  if (input.time) {
    const { hour, minute } = input.time;
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) throw new RangeError('Hour must be 0–23');
    if (!Number.isInteger(minute) || minute < 0 || minute > 59) throw new RangeError('Minute must be 0–59');
  }
  if (!Number.isFinite(input.latitude) || Math.abs(input.latitude) > 90) throw new RangeError('Latitude must be −90…90');
  if (!Number.isFinite(input.longitude) || Math.abs(input.longitude) > 180) throw new RangeError('Longitude must be −180…180');
}

/** The local wall time of a birth input (12:00 when unknown). */
export function localTimeOf(input: BirthInput): LocalDateTime {
  return {
    ...input.date,
    hour: input.time?.hour ?? UNKNOWN_TIME_HOUR,
    minute: input.time?.minute ?? 0,
  };
}

/** Builds the Western chart for an instant and place. */
export function westernChartAt(date: Date, latitude: number, longitude: number): WesternChart {
  const houses = computeHouses(date, latitude, longitude);
  const planets = planetStates(date, PLANETS).map((p) => ({
    ...toSignPosition(p.longitude),
    id: p.id,
    speed: p.speed,
    retrograde: p.retrograde,
    house: houseOf(p.longitude, houses.cusps),
  }));
  return {
    planets,
    ascendant: toSignPosition(houses.ascendant),
    midheaven: toSignPosition(houses.midheaven),
    cusps: houses.cusps,
    houseSystem: houses.system,
    fellBackToWholeSign: houses.fellBackToWholeSign,
  };
}

/** Sidereal Lagna (ascendant) at an instant and place. */
export function siderealAscendantAt(date: Date, latitude: number, longitude: number): number {
  return toSidereal(computeHouses(date, latitude, longitude, 'whole-sign').ascendant, lahiriAyanamsa(date));
}

/** Builds the Vedic chart for an instant and place. */
export function vedicChartAt(date: Date, latitude: number, longitude: number, nodeType: NodeType = 'mean'): VedicChart {
  const ayanamsa = lahiriAyanamsa(date);
  const lagnaLon = siderealAscendantAt(date, latitude, longitude);
  const lagna = { ...toSignPosition(lagnaLon), nakshatra: nakshatraOf(lagnaLon) };
  const rahu = rahuLongitude(date, nodeType);
  const nodeRetrograde = rahuSpeed(date, nodeType) < 0;
  const points: { id: VedicBodyId; tropical: number; retrograde: boolean }[] = [
    ...planetStates(date, CLASSICAL_PLANETS).map((p) => ({ id: p.id, tropical: p.longitude, retrograde: p.retrograde })),
    { id: 'Rahu', tropical: rahu, retrograde: nodeRetrograde },
    { id: 'Ketu', tropical: ketuFromRahu(rahu), retrograde: nodeRetrograde },
  ];
  const planets = points.map((p) => {
    const sid = toSidereal(p.tropical, ayanamsa);
    const pos = toSignPosition(sid);
    return {
      ...pos,
      id: p.id,
      retrograde: p.retrograde,
      house: houseFromSign(pos.signIndex, lagna.signIndex),
      dignity: p.id === 'Rahu' || p.id === 'Ketu' ? null : dignityOf(p.id, pos.sign),
      nakshatra: nakshatraOf(sid),
    };
  });
  return { ayanamsa, nodeType, lagna, planets };
}

/** Computes the full natal chart (Western + Vedic) for a birth input. */
export function computeNatalChart(input: BirthInput): NatalChart {
  validateBirthInput(input);
  const time = resolveLocalTime(localTimeOf(input), input.zone);
  return {
    input,
    time,
    timeUnknown: input.time === undefined,
    western: westernChartAt(time.utc, input.latitude, input.longitude),
    vedic: vedicChartAt(time.utc, input.latitude, input.longitude, input.nodeType ?? 'mean'),
  };
}

/** Looks up a Vedic body in a chart; throws if absent (charts always contain all bodies). */
export function vedicBody(chart: VedicChart, id: VedicBodyId): VedicPlanet {
  const found = chart.planets.find((p) => p.id === id);
  if (!found) throw new Error(`Body ${id} missing from Vedic chart`);
  return found;
}

/** Looks up a Western body in a chart; throws if absent. */
export function westernBody(chart: WesternChart, id: PlanetId): WesternPlanet {
  const found = chart.planets.find((p) => p.id === id);
  if (!found) throw new Error(`Body ${id} missing from Western chart`);
  return found;
}
