import type { HorizontalPosition, ZodiacSystem } from '../astro/sky';
import type { SkyFrame } from '../components/sky/useSkyFrame';
import { arcRuns, eclipticPositionAt, signArc, signStartTropical } from './eclipticArc';
import { altAzToXY, eclipticSegmentsToPolylines } from './skyProjection';
import { placeLabels, separateDiscs, type PlacedLabel } from './skyLayout';
import { starVisibility, sunGlowStrength } from './skyPalette';
import { DIR8, type Dir8 } from './skyWords';

/** Outer rim radius of the compass as a multiple of the horizon radius. */
export const RIM_FACTOR = 1.36;

const f1 = (v: number): string => v.toFixed(1);

/** Rim degree ticks every 5° (longer every 30°), turned with the view. */
export function rimTicksPath(R: number, rotationDeg: number): string {
  const outer = R * RIM_FACTOR;
  let d = '';
  for (let az = 0; az < 360; az += 5) {
    const a = ((az - rotationDeg) * Math.PI) / 180;
    const r0 = az % 30 === 0 ? outer - 12 : outer - 6;
    d += `M${f1(-r0 * Math.sin(a))},${f1(-r0 * Math.cos(a))}L${f1(-outer * Math.sin(a))},${f1(-outer * Math.cos(a))}`;
  }
  return d;
}

/** Eight spokes from the zenith to the horizon. */
export function spokesPath(R: number, rotationDeg: number): string {
  let d = '';
  for (let az = 0; az < 360; az += 45) {
    const a = ((az - rotationDeg) * Math.PI) / 180;
    d += `M0,0L${f1(-R * Math.sin(a))},${f1(-R * Math.cos(a))}`;
  }
  return d;
}

/** Positions of the eight compass letters at radius r (east on the left when north is up). */
export function cardinalPoints(r: number, rotationDeg: number): { dir: Dir8; x: number; y: number; major: boolean }[] {
  return DIR8.map((dir, i) => {
    const a = ((i * 45 - rotationDeg) * Math.PI) / 180;
    return { dir, x: -r * Math.sin(a), y: -r * Math.cos(a), major: i % 2 === 0 };
  });
}

/** Options for laying out the sky compass. */
export interface CompassSceneOptions {
  /** Horizon radius in user units. */
  R: number;
  /** View rotation (degrees): the azimuth drawn at the top. */
  rotationDeg: number;
  showBelow: boolean;
  zodiac: ZodiacSystem;
  focusIdx: number;
  risingIdx: number;
  /** Natal tropical longitudes to mark on tonight's ecliptic. */
  natal: Readonly<Record<'Sun' | 'Moon' | 'ASC', number>>;
  /** User units per CSS pixel (labels keep a constant on-screen size). */
  k: number;
  selectedId: string | null;
}

/** A projected point. */
export interface ScenePoint {
  x: number;
  y: number;
  below: boolean;
}

/** A planet or node disc (display position may be pushed away from the true one). */
export interface SceneBody extends ScenePoint {
  id: SkyFrame['bodyLongitudes'][number]['id'];
  trueX: number;
  trueY: number;
  r: number;
  position: HorizontalPosition;
  label: PlacedLabel | null;
}

/** A star dot. */
export interface SceneStar extends ScenePoint {
  id: string;
  name: string;
  r: number;
  opacity: number;
  showName: boolean;
  /** 1-based nakshatra number when the star is a yogatara. */
  yogatara: number | null;
  position: HorizontalPosition;
}

/** A sign label pill on the ecliptic. */
export interface SignLabel {
  x: number;
  y: number;
  /** True when the sign is below the horizon and the label sits at the horizon edge instead. */
  hidden: boolean;
}

/** Everything the sky compass draws, in user units around (0, 0). */
export interface CompassScene {
  eclipticAbove: string[];
  eclipticBelow: string[];
  boundaryTicks: string;
  signGlyphs: { signIndex: number; x: number; y: number; below: boolean }[];
  /** `target` is where influence arrows point: the sign's middle, or the horizon edge when it is hidden below. */
  focusArc: { above: string[]; below: string[]; label: SignLabel; target: { x: number; y: number } };
  risingArc: { paths: string[]; label: SignLabel };
  natalMarks: { id: 'Sun' | 'Moon' | 'ASC'; x: number; y: number }[];
  bodies: SceneBody[];
  stars: SceneStar[];
  asc: ScenePoint;
  sunGlow: { x: number; y: number; strength: number };
}

const NAME_DENSE_K = 1.45;

function projector(o: CompassSceneOptions): (p: HorizontalPosition) => ScenePoint | null {
  return (p) => {
    const m = altAzToXY(p.azimuth, p.altitude, o.rotationDeg, o.R, o.showBelow);
    return m ? { x: m.x, y: m.y, below: m.belowHorizon } : null;
  };
}

function toPolyline(points: readonly ScenePoint[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

/** Unit normal of the ecliptic at a longitude, from neighbouring samples (screen space). */
function eclipticNormal(o: CompassSceneOptions, frame: SkyFrame, lon: number): { nx: number; ny: number } {
  const a = altAzToXY(...azAlt(eclipticPositionAt(frame.ecliptic.points, lon - 1)), o.rotationDeg, o.R, true);
  const b = altAzToXY(...azAlt(eclipticPositionAt(frame.ecliptic.points, lon + 1)), o.rotationDeg, o.R, true);
  if (!a || !b) return { nx: 0, ny: -1 };
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { nx: -dy / len, ny: dx / len };
}

function azAlt(p: HorizontalPosition): [number, number] {
  return [p.azimuth, p.altitude];
}

function signLabelAt(o: CompassSceneOptions, frame: SkyFrame, startLon: number, side: 1 | -1): SignLabel {
  const mid = eclipticPositionAt(frame.ecliptic.points, startLon + 15);
  const hidden = mid.altitude < 0 && !o.showBelow;
  const p = altAzToXY(mid.azimuth, hidden ? 0 : mid.altitude, o.rotationDeg, o.R, true);
  if (!p) return { x: 0, y: 0, hidden };
  const scale = Math.min(o.k, 1.9);
  if (hidden) {
    const r = Math.hypot(p.x, p.y) || 1;
    const inset = 16 * scale;
    return { x: (p.x / r) * (r - inset), y: (p.y / r) * (r - inset), hidden };
  }
  const n = eclipticNormal(o, frame, startLon + 15);
  return { x: p.x + n.nx * 20 * scale * side, y: p.y + n.ny * 20 * scale * side, hidden };
}

function signTarget(o: CompassSceneOptions, frame: SkyFrame, startLon: number): { x: number; y: number } {
  const mid = eclipticPositionAt(frame.ecliptic.points, startLon + 15);
  const hidden = mid.altitude < 0 && !o.showBelow;
  const p = altAzToXY(mid.azimuth, hidden ? 0 : mid.altitude, o.rotationDeg, o.R, true);
  return p ? { x: p.x, y: p.y } : { x: 0, y: 0 };
}

function signArcPaths(o: CompassSceneOptions, frame: SkyFrame, startLon: number): { above: string[]; below: string[] } {
  const project = projector({ ...o, showBelow: true });
  const runs = arcRuns(signArc(frame.ecliptic.points, startLon));
  const above: string[] = [];
  const below: string[] = [];
  for (const run of runs) {
    const pts = run.positions.map(project).filter((p): p is ScenePoint => p !== null);
    if (pts.length < 2) continue;
    if (!run.below) above.push(toPolyline(pts));
    else if (o.showBelow) below.push(toPolyline(pts));
  }
  return { above, below };
}

function eclipticMarks(o: CompassSceneOptions, frame: SkyFrame): Pick<CompassScene, 'boundaryTicks' | 'signGlyphs'> {
  const project = projector(o);
  let ticks = '';
  const signGlyphs: CompassScene['signGlyphs'] = [];
  for (const b of frame.ecliptic.boundaries) {
    const at = project(b.position);
    const n = eclipticNormal(o, frame, b.tropicalLongitude);
    if (at) ticks += `M${(at.x - n.nx * 6).toFixed(1)},${(at.y - n.ny * 6).toFixed(1)}L${(at.x + n.nx * 6).toFixed(1)},${(at.y + n.ny * 6).toFixed(1)}`;
    const mid = project(eclipticPositionAt(frame.ecliptic.points, b.tropicalLongitude + 15));
    const nm = eclipticNormal(o, frame, b.tropicalLongitude + 15);
    if (mid) signGlyphs.push({ signIndex: b.signIndex, x: mid.x - nm.nx * 14, y: mid.y - nm.ny * 14, below: mid.below });
  }
  return { boundaryTicks: ticks, signGlyphs };
}

function layoutBodies(o: CompassSceneOptions, frame: SkyFrame): SceneBody[] {
  const project = projector(o);
  const rDisc = Math.min(18, Math.max(9, 8.5 * o.k));
  const raw = [...frame.planets, ...frame.nodes].flatMap(({ id, position }) => {
    const p = project(position);
    if (!p) return [];
    const r = id === 'Sun' ? rDisc * 1.3 : id === 'Moon' ? rDisc * 1.2 : rDisc;
    return [{ id, position, p, r }];
  });
  const shown = separateDiscs(raw.map((b) => ({ id: b.id, x: b.p.x, y: b.p.y, r: b.r })));
  const fs = 10.5 * o.k;
  const labels = placeLabels(
    raw
      .filter((b) => o.k < NAME_DENSE_K || b.id === o.selectedId)
      .map((b) => {
        const s = shown.get(b.id) ?? b.p;
        return { id: b.id, x: s.x, y: s.y, r: b.r, width: b.id.length * fs * 0.56, height: fs * 1.1, force: b.id === o.selectedId };
      }),
    raw.map((b) => {
      const s = shown.get(b.id) ?? b.p;
      return { x0: s.x - b.r, y0: s.y - b.r, x1: s.x + b.r, y1: s.y + b.r };
    }),
  );
  return raw.map((b) => {
    const s = shown.get(b.id) ?? b.p;
    return { id: b.id, x: s.x, y: s.y, trueX: b.p.x, trueY: b.p.y, below: b.p.below, r: b.r, position: b.position, label: labels.get(b.id) ?? null };
  });
}

function layoutStars(o: CompassSceneOptions, frame: SkyFrame): SceneStar[] {
  const project = projector(o);
  const vis = starVisibility(frame.sunAltitude);
  const nameMag = o.k < NAME_DENSE_K ? 1.25 : 0.5;
  return frame.stars.flatMap(({ star, position }) => {
    const p = project(position);
    if (!p) return [];
    return [
      {
        ...p,
        id: star.id,
        name: star.name,
        r: Math.min(4.6, Math.max(1.3, 3.4 - star.mag * 0.8)),
        opacity: p.below ? Math.min(vis, 0.7) : vis,
        showName: (star.mag <= nameMag && !p.below) || star.id === o.selectedId,
        yogatara: star.yogataraOf === undefined ? null : star.yogataraOf + 1,
        position,
      },
    ];
  });
}

/** Lays out the whole sky compass for a frame (pure; no DOM). */
export function compassScene(frame: SkyFrame, o: CompassSceneOptions): CompassScene {
  const { sky, annulus } = eclipticSegmentsToPolylines(frame.ecliptic.points, o.rotationDeg, o.R, o.showBelow);
  const focusStart = signStartTropical(o.focusIdx, o.zodiac, frame.ayanamsa);
  const risingStart = signStartTropical(o.risingIdx, o.zodiac, frame.ayanamsa);
  const focus = signArcPaths(o, frame, focusStart);
  const rising = signArcPaths(o, frame, risingStart);
  const project = projector({ ...o, showBelow: true });
  const natalMarks = (['Sun', 'Moon', 'ASC'] as const).flatMap((id) => {
    const pos = eclipticPositionAt(frame.ecliptic.points, o.natal[id]);
    if (pos.altitude < 0 && !o.showBelow) return [];
    const p = project(pos);
    return p ? [{ id, x: p.x, y: p.y }] : [];
  });
  const asc = project({ azimuth: frame.ascendantPosition.azimuth, altitude: Math.max(0, frame.ascendantPosition.altitude) }) ?? { x: 0, y: 0, below: false };
  const sun = frame.planets.find((p) => p.id === 'Sun')?.position ?? { azimuth: 0, altitude: -90 };
  const glow = project({ azimuth: sun.azimuth, altitude: Math.max(sun.altitude, -8) }) ?? { x: 0, y: 0, below: true };
  return {
    eclipticAbove: sky,
    eclipticBelow: annulus,
    ...eclipticMarks(o, frame),
    focusArc: { ...focus, label: signLabelAt(o, frame, focusStart, 1), target: signTarget(o, frame, focusStart) },
    risingArc: { paths: [...rising.above, ...rising.below], label: signLabelAt(o, frame, risingStart, -1) },
    natalMarks,
    bodies: layoutBodies(o, frame),
    stars: layoutStars(o, frame),
    asc,
    sunGlow: { x: glow.x, y: glow.y, strength: sunGlowStrength(sun.altitude) },
  };
}
