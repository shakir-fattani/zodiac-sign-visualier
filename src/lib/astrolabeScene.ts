import type { ZodiacSystem } from '../astro/sky';
import type { SkyFrame } from '../components/sky/useSkyFrame';
import { astrolabeAngle, pointAtAngle, stackLevels } from './skyProjection';
import { norm360 } from './skyWords';

/** Radii of the astrolabe rings (user units around 0, 0). */
export const ASTRO_R = { rim: 300, out: 286, band: 242, track: 214, track2: 188, natal: 152, inner: 128 } as const;

/** Options for laying out the astrolabe. */
export interface AstrolabeSceneOptions {
  zodiac: ZodiacSystem;
  /** Manual rotation of the whole dial (degrees, clockwise). */
  rotationDeg: number;
  /** Natal longitudes in the chosen zodiac, by body id, plus the natal ASC. */
  natal: Readonly<Record<string, number>>;
  natalAsc: number;
  /** Disc radius (user units) for the planets. */
  discR: number;
}

/** A point on the dial, with its SVG angle. */
export interface DialPoint {
  x: number;
  y: number;
  angle: number;
}

/** A planet riding the ring. */
export interface DialBody extends DialPoint {
  id: SkyFrame['bodyLongitudes'][number]['id'];
  lon: number;
  /** Exact-degree tick on the inner edge of the sign band. */
  tick: { x1: number; y1: number; x2: number; y2: number };
  /** Leader from the tick to the disc. */
  leader: { x1: number; y1: number; x2: number; y2: number };
}

/** Everything the astrolabe draws. */
export interface AstrolabeScene {
  asc: number;
  mc: number;
  /** SVG rotation (degrees) for the rigid zodiac ring drawn with Aries 0° at angle 180°. */
  ringRotation: number;
  signs: { signIndex: number; glyph: DialPoint; name: DialPoint; mid: DialPoint }[];
  bodies: DialBody[];
  ghosts: (DialPoint & { id: string; lon: number })[];
  natalAsc: DialPoint;
  ascPin: DialPoint;
  mcPin: DialPoint;
  ascAxis: { x1: number; y1: number; x2: number; y2: number };
  mcAxis: { x1: number; y1: number; x2: number; y2: number };
}

const TRACK_LEVELS = 3;

/** Converts a frame longitude to the chosen zodiac. */
export function zodiacLongitude(tropical: number, zodiac: ZodiacSystem, ayanamsa: number): number {
  return norm360(zodiac === 'sidereal' ? tropical - ayanamsa : tropical);
}

function at(r: number, angle: number): DialPoint {
  const p = pointAtAngle(0, 0, r, angle);
  return { x: p.x, y: p.y, angle };
}

function axis(angle: number): { x1: number; y1: number; x2: number; y2: number } {
  const a = pointAtAngle(0, 0, ASTRO_R.inner, angle);
  const b = pointAtAngle(0, 0, ASTRO_R.rim - 10, angle);
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
}

/** Lays out the astrolabe for a frame: the ASC at 9 o'clock, signs counter-clockwise, planets on stacked tracks. */
export function astrolabeScene(frame: SkyFrame, o: AstrolabeSceneOptions): AstrolabeScene {
  const asc = zodiacLongitude(frame.ascendantDeg, o.zodiac, frame.ayanamsa);
  const mc = zodiacLongitude(frame.midheavenDeg, o.zodiac, frame.ayanamsa);
  const angleOf = (lon: number): number => astrolabeAngle(lon, asc, o.rotationDeg);
  const signs = Array.from({ length: 12 }, (_, i) => {
    const a = angleOf(i * 30 + 15);
    return { signIndex: i, glyph: at((ASTRO_R.out + ASTRO_R.band) / 2 + 6, a), name: at(ASTRO_R.band + 10, a), mid: at(ASTRO_R.band - 4, a) };
  });
  const lons = frame.bodyLongitudes.map((b) => ({ id: b.id, lon: o.zodiac === 'sidereal' ? b.sidereal : b.tropical }));
  const minSep = ((o.discR * 2.1) / ASTRO_R.track) * (180 / Math.PI);
  const levels = stackLevels(lons.map((b) => b.lon), minSep, TRACK_LEVELS);
  const tracks = [ASTRO_R.track, ASTRO_R.track2, ASTRO_R.track2 - o.discR * 2.1];
  const bodies = lons.map((b, i) => {
    const a = angleOf(b.lon);
    const r = tracks[levels[i] ?? 0] ?? ASTRO_R.track;
    const p = at(r, a);
    const t0 = pointAtAngle(0, 0, ASTRO_R.band, a);
    const t1 = pointAtAngle(0, 0, ASTRO_R.band - 9, a);
    const l1 = pointAtAngle(0, 0, r + o.discR, a);
    return { ...p, id: b.id, lon: b.lon, tick: { x1: t0.x, y1: t0.y, x2: t1.x, y2: t1.y }, leader: { x1: t1.x, y1: t1.y, x2: l1.x, y2: l1.y } };
  });
  // The natal ASC is drawn as its own diamond, not as a body ghost.
  const ghosts = Object.entries(o.natal)
    .filter(([id]) => id !== 'ASC')
    .map(([id, lon]) => ({ ...at(ASTRO_R.natal, angleOf(lon)), id, lon }));
  return {
    asc,
    mc,
    ringRotation: asc + o.rotationDeg,
    signs,
    bodies,
    ghosts,
    natalAsc: at(ASTRO_R.natal, angleOf(o.natalAsc)),
    ascPin: at(ASTRO_R.rim + 4, angleOf(asc)),
    mcPin: at(ASTRO_R.rim + 4, angleOf(mc)),
    ascAxis: axis(angleOf(asc)),
    mcAxis: axis(angleOf(mc)),
  };
}

/** Annular sector path for sign `i` on a ring drawn with Aries 0° at SVG angle 180° (rotate the group to place it). */
export function signSectorPath(i: number, r0: number, r1: number): string {
  const a0 = 180 - i * 30;
  const a1 = 180 - (i + 1) * 30;
  const p0 = pointAtAngle(0, 0, r1, a0);
  const p1 = pointAtAngle(0, 0, r1, a1);
  const p2 = pointAtAngle(0, 0, r0, a1);
  const p3 = pointAtAngle(0, 0, r0, a0);
  const f = (n: number): string => n.toFixed(2);
  return `M${f(p0.x)},${f(p0.y)}A${r1},${r1} 0 0 0 ${f(p1.x)},${f(p1.y)}L${f(p2.x)},${f(p2.y)}A${r0},${r0} 0 0 1 ${f(p3.x)},${f(p3.y)}Z`;
}

/** Degree ticks for the ring (drawn with Aries 0° at angle 180°). */
export function ringTicksPath(): string {
  let d = '';
  for (let deg = 0; deg < 360; deg += 1) {
    const len = deg % 30 === 0 ? ASTRO_R.out - ASTRO_R.band : deg % 10 === 0 ? 10 : deg % 5 === 0 ? 7 : 3.5;
    const a = pointAtAngle(0, 0, ASTRO_R.out, 180 - deg);
    const b = pointAtAngle(0, 0, ASTRO_R.out - len, 180 - deg);
    d += `M${a.x.toFixed(1)},${a.y.toFixed(1)}L${b.x.toFixed(1)},${b.y.toFixed(1)}`;
  }
  return d;
}
