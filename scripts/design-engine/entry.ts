/**
 * Browser bundle of the real calculation core for design prototypes (hackathon). Exposes `window.SkyEngine`.
 * Build: npx vite build --config scripts/design-engine/vite.config.ts
 */
import starsJson from '../../src/data/stars.json';
import { computeNatalChart, vedicBody, westernBody, type BirthInput, type NatalChart } from '../../src/astro/chart';
import { degreeInSign, signName } from '../../src/astro/angles';
import { computeHouses } from '../../src/astro/houses';
import { ageAt, laneResolvable, signLanes, transitsOverNatal, type LaneBody, type LaneSystem } from '../../src/astro/moment';
import { eclipticLongitudesAt, eclipticOnHorizon, eclipticPointHorizontal, horizontalNodes, horizontalPlanets, horizontalStars, moonIlluminatedFraction, moonPhaseAngle, parseStarCatalogue, sunGeometricAltitude, twilightPhase, type ZodiacSystem } from '../../src/astro/sky';
import { nakshatraOf } from '../../src/astro/vedic';
import { computeTicks, lifetimeBounds, MS, ZOOM_LEVELS, type ScaleView } from '../../src/lib/timeScale';

const STARS = parseStarCatalogue(starsJson);
const FIXTURE_A: BirthInput = { date: { year: 1998, month: 10, day: 5 }, time: { hour: 16, minute: 0 }, latitude: 24.8607, longitude: 67.0011, zone: 'Asia/Karachi' };

function summary(natal: NatalChart) {
  const moon = vedicBody(natal.vedic, 'Moon');
  const deg = (d: number) => `${Math.floor(d)}°${String(Math.round((d % 1) * 60)).padStart(2, '0')}′`;
  return {
    western: {
      sun: `${westernBody(natal.western, 'Sun').sign} ${deg(westernBody(natal.western, 'Sun').degree)}`,
      moon: `${westernBody(natal.western, 'Moon').sign} ${deg(westernBody(natal.western, 'Moon').degree)}`,
      rising: `${natal.western.ascendant.sign} ${deg(natal.western.ascendant.degree)}`,
    },
    vedic: { lagna: `${natal.vedic.lagna.sign} ${deg(natal.vedic.lagna.degree)}`, rashi: moon.sign, nakshatra: `${moon.nakshatra.name} pada ${moon.nakshatra.pada}` },
  };
}

function createEngine(input: BirthInput) {
  const natal = computeNatalChart(input);
  const birthMs = natal.time.utc.getTime();
  const place = { latitude: input.latitude, longitude: input.longitude };
  return {
    input,
    birthMs,
    zone: input.zone,
    place,
    person: summary(natal),
    bounds: lifetimeBounds(birthMs, input.zone),
    zoomLevels: ZOOM_LEVELS,
    MS,
    /** Everything needed to draw the sky at an instant (both compass views). */
    frame(ms: number, opts: { zodiac?: ZodiacSystem; eclipticStepDeg?: number } = {}) {
      const m = new Date(ms);
      const zodiac = opts.zodiac ?? 'sidereal';
      const lon = eclipticLongitudesAt(m, natal.vedic.nodeType);
      const hz = new Map([...horizontalPlanets(m, place).map((p) => [p.id, p.position] as const), ...horizontalNodes(m, place).map((p) => [p.id, p.position] as const)]);
      const houses = computeHouses(m, place.latitude, place.longitude);
      const phase = moonPhaseAngle(m);
      return {
        ms,
        sunAltitude: hz.get('Sun')?.altitude ?? 0,
        twilight: twilightPhase(sunGeometricAltitude(m, place)),
        moon: { phaseAngle: phase, illuminated: moonIlluminatedFraction(phase) },
        ascendant: { tropical: houses.ascendant, horizon: eclipticPointHorizontal(houses.ascendant, m, place) },
        midheaven: { tropical: houses.midheaven },
        ayanamsa: lon.ayanamsa,
        bodies: lon.bodies.map((b) => {
          const p = hz.get(b.id);
          const z = zodiac === 'sidereal' ? b.sidereal : b.tropical;
          return { id: b.id, azimuth: p?.azimuth ?? 0, altitude: p?.altitude ?? 0, tropical: b.tropical, sidereal: b.sidereal, sign: signName(z), degreeInSign: degreeInSign(z), nakshatra: nakshatraOf(b.sidereal).name };
        }),
        stars: horizontalStars(m, place, STARS).map(({ star, position }) => ({ id: star.id, name: star.name, mag: star.mag, bright: star.bright, yogataraOf: star.yogataraOf ?? null, azimuth: position.azimuth, altitude: position.altitude })),
        ecliptic: eclipticOnHorizon(m, place, zodiac, opts.eclipticStepDeg ?? 5),
      };
    },
    /** Age at an instant (calendar, birth zone). */
    age: (ms: number) => ageAt(new Date(birthMs), new Date(Math.max(ms, birthMs)), input.zone),
    /** Transits over the natal chart (Western natal houses; Vedic houses from Lagna and Moon). */
    transits: (ms: number) => transitsOverNatal(new Date(ms), natal, { includeSpeed: false }),
    /** Sign segments of a body across [startMs, endMs] for lifetime "planet lanes". */
    lanes: (body: LaneBody, startMs: number, endMs: number, samples: number, system: LaneSystem = 'sidereal') =>
      signLanes(body, new Date(startMs), new Date(endMs), { samples, system, refine: endMs - startMs <= 40 * MS.day }).map((s) => ({ startMs: s.start.getTime(), endMs: s.end.getTime(), sign: s.sign, signIndex: s.signIndex })),
    laneResolvable: (body: LaneBody, intervalMs: number) => laneResolvable(body, intervalMs),
    /** Calendar-aligned ticks in the birth zone for a visible window. */
    ticks: (view: ScaleView, widthPx: number) => computeTicks(view, widthPx, input.zone),
  };
}

declare global {
  interface Window {
    SkyEngine: ReturnType<typeof createEngine> & { create: typeof createEngine };
  }
}

window.SkyEngine = Object.assign(createEngine(FIXTURE_A), { create: createEngine });
