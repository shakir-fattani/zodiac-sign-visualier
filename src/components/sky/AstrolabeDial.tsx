import { useMemo, useState, type ReactNode, type PointerEvent, type WheelEvent } from 'react';
import { SIGNS, signName } from '../../astro/angles';
import type { ZodiacSystem } from '../../astro/sky';
import { signGlyph } from '../../lib/signs';
import { planetGlyph, nodeGlyph } from '../../lib/planetGlyphs';
import { astrolabeAngle, formatAzimuth, pointAtAngle, stackLevels } from '../../lib/skyProjection';
import { frameZodiacLongitude, type SkyFrame } from './useSkyFrame';
import { t } from '../../i18n/strings';

interface AstrolabeDialProps {
  frame: SkyFrame;
  zodiac: ZodiacSystem;
  animateRete: boolean;
  rotationDeg: number;
  bindRotate: {
    onPointerDown: (e: PointerEvent) => void;
    onPointerMove: (e: PointerEvent) => void;
    onPointerUp: (e: PointerEvent) => void;
    onPointerCancel: (e: PointerEvent) => void;
    onWheel: (e: WheelEvent) => void;
  };
}

const SIZE = 480;
const CX = 240;
const CY = 240;
const OUTER = 200;
const RETE = 165;
const TRACK = 125;
/** Inward step between stacked planet tracks, and the closeness that triggers stacking. */
const TRACK_STEP = 24;
const STACK_SEP_DEG = 9;
const TRACK_LEVELS = 4;
/** Extra room around the dial so pointer labels are never clipped. */
const PAD = 44;

interface BodyMark {
  id: string;
  lon: number;
  glyph: string;
  altAz?: string;
}

/**
 * Brass astrolabe: a fixed limb and ASC pointer at 9 o'clock, and a rete (zodiac ring) turned so the current
 * ascendant sits at the pointer, with the zodiac running counter-clockwise like the chart wheel. The whole dial can be
 * rotated by hand (`rotationDeg`); labels stay upright.
 */
export function AstrolabeDial({ frame, zodiac, animateRete, rotationDeg, bindRotate }: AstrolabeDialProps) {
  const [focusId, setFocusId] = useState<string | null>(null);
  const asc = frameZodiacLongitude(frame, frame.ascendantDeg, zodiac);
  const mc = frameZodiacLongitude(frame, frame.midheavenDeg, zodiac);
  // Rete drawn at angle −L; rotating it by 180 + ASC yields astrolabeAngle(L, ASC).
  const reteDeg = 180 + asc;
  const upright = -(reteDeg + rotationDeg);
  const transition = animateRete ? 'motion-safe:transition-transform motion-safe:duration-[var(--duration-normal)]' : '';
  const bodies = useMemo(() => bodyMarks(frame, zodiac), [frame, zodiac]);
  const levels = useMemo(() => stackLevels(bodies.map((b) => b.lon), STACK_SEP_DEG, TRACK_LEVELS), [bodies]);
  const mcPoint = pointAtAngle(CX, CY, OUTER + 10, astrolabeAngle(mc, asc));

  return (
    <svg viewBox={`${-PAD} ${-PAD} ${SIZE + 2 * PAD} ${SIZE + 2 * PAD}`} className="mx-auto w-full max-w-[560px] touch-none" role="img" {...bindRotate}>
      <title>{t('skyAstrolabeTitle')}</title>
      <desc>{t('skyAstrolabeDesc')}</desc>
      <g style={{ transform: `rotate(${rotationDeg}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
        <circle cx={CX} cy={CY} r={OUTER + 6} fill="var(--astrolabe-bg)" stroke="var(--secondary)" strokeWidth={2} />
        {limbTicks()}
        <line x1={CX - OUTER} y1={CY} x2={CX - OUTER - 18} y2={CY} stroke="var(--secondary)" strokeWidth={2} />
        <UprightText x={CX - OUTER - 24} y={CY + 4} rotate={-rotationDeg} anchor="end">{t('skyAsc')}</UprightText>
        <circle cx={mcPoint.x} cy={mcPoint.y} r={3} fill="var(--accent)" />
        <UprightText x={mcPoint.x} y={mcPoint.y - 8} rotate={-rotationDeg} anchor="middle">MC</UprightText>
        <g className={transition} style={{ transform: `rotate(${reteDeg}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
          {SIGNS.map((sign, i) => {
            const p = pointAtAngle(CX, CY, RETE - 12, -(i * 30 + 15));
            return (
              <g key={sign}>
                <path d={signArc(RETE - 24, RETE, i * 30, i * 30 + 30)} fill="none" stroke="var(--rule)" strokeWidth={0.5} />
                <text x={p.x} y={p.y} className="glyph fill-[var(--text-muted)] text-[13px]" textAnchor="middle" dominantBaseline="middle" style={{ transform: `rotate(${upright}deg)`, transformOrigin: `${p.x}px ${p.y}px` }}>
                  {signGlyph(sign)}
                </text>
              </g>
            );
          })}
          {[...frame.starTropicalLongitudes.entries()].map(([id, tropical]) => {
            const lon = frameZodiacLongitude(frame, tropical, zodiac);
            const tip = pointAtAngle(CX, CY, RETE - 26, -lon);
            const base = pointAtAngle(CX, CY, RETE - 40, -lon);
            return <line key={id} x1={base.x} y1={base.y} x2={tip.x} y2={tip.y} stroke="var(--secondary)" strokeWidth={1} />;
          })}
          {bodies.map((body, i) => {
            const pt = pointAtAngle(CX, CY, TRACK - (levels[i] ?? 0) * TRACK_STEP, -body.lon);
            return (
              <g key={body.id} role="img" tabIndex={0} aria-label={bodyTip(body)} onFocus={() => setFocusId(body.id)} onBlur={() => setFocusId(null)}>
                <circle cx={pt.x} cy={pt.y} r={10} fill="var(--surface)" stroke="var(--rule)" strokeWidth={0.75} />
                <text x={pt.x} y={pt.y} className="glyph fill-[var(--text)] text-[14px]" textAnchor="middle" dominantBaseline="middle" style={{ transform: `rotate(${upright}deg)`, transformOrigin: `${pt.x}px ${pt.y}px` }}>
                  {body.glyph}
                </text>
                {focusId === body.id ? <title>{bodyTip(body)}</title> : null}
              </g>
            );
          })}
        </g>
      </g>
    </svg>
  );
}

interface UprightTextProps {
  x: number;
  y: number;
  rotate: number;
  anchor: 'start' | 'middle' | 'end';
  children: ReactNode;
}

function UprightText({ x, y, rotate, anchor, children }: UprightTextProps) {
  return (
    <text x={x} y={y} textAnchor={anchor} className="fill-[var(--secondary)] text-[10px] uppercase tracking-widest" style={{ transform: `rotate(${rotate}deg)`, transformOrigin: `${x}px ${y}px` }}>
      {children}
    </text>
  );
}

function limbTicks(): ReactNode {
  return Array.from({ length: 36 }, (_, i) => {
    const d = i * 10;
    const inner = d % 30 === 0 ? OUTER - 12 : OUTER - 6;
    const a = pointAtAngle(CX, CY, OUTER, d);
    const b = pointAtAngle(CX, CY, inner, d);
    return <line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--secondary)" strokeWidth={d % 30 === 0 ? 1.2 : 0.6} opacity={0.85} />;
  });
}

function bodyMarks(frame: SkyFrame, zodiac: ZodiacSystem): BodyMark[] {
  const azimuthOf = new Map<string, string>([
    ...frame.planets.map(({ id, position }) => [id, formatAzimuth(position.azimuth)] as const),
    ...frame.nodes.map(({ id, position }) => [id, formatAzimuth(position.azimuth)] as const),
  ]);
  return frame.bodyLongitudes.map((b) => ({
    id: b.id,
    lon: zodiac === 'sidereal' ? b.sidereal : b.tropical,
    glyph: b.id === 'Rahu' || b.id === 'Ketu' ? nodeGlyph(b.id) : planetGlyph(b.id),
    altAz: azimuthOf.get(b.id),
  }));
}

/** Annular sector between radii r1 < r2 from longitude `start` to `end`, in rete coordinates (angle −L). */
function signArc(r1: number, r2: number, start: number, end: number): string {
  const p1 = pointAtAngle(CX, CY, r2, -start);
  const p2 = pointAtAngle(CX, CY, r2, -end);
  const p3 = pointAtAngle(CX, CY, r1, -end);
  const p4 = pointAtAngle(CX, CY, r1, -start);
  return `M ${p1.x} ${p1.y} A ${r2} ${r2} 0 0 0 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${r1} ${r1} 0 0 1 ${p4.x} ${p4.y} Z`;
}

function bodyTip(body: BodyMark): string {
  const deg = Math.floor(body.lon % 30);
  return `${body.id} · ${signName(body.lon)} ${deg}°${body.altAz ? ` · ${body.altAz}` : ''}`;
}
