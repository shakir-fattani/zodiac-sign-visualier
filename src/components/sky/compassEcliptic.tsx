import { signGlyph } from '../../lib/signs';
import { altAzToXY, eclipticSegmentsToPolylines } from '../../lib/skyProjection';
import type { EclipticOnHorizon, HorizontalPosition } from '../../astro/sky';
import { t } from '../../i18n/strings';

interface CompassEclipticProps {
  cx: number;
  cy: number;
  R: number;
  rotationDeg: number;
  showBelow: boolean;
  ecliptic: EclipticOnHorizon;
  /** The ascendant's horizontal position (from the sky frame). */
  ascendant: HorizontalPosition;
}

/** Ecliptic arc, sign-boundary glyphs and the ascendant marker on the sky compass. */
export function CompassEcliptic({ cx, cy, R, rotationDeg, showBelow, ecliptic, ascendant }: CompassEclipticProps) {
  const { sky, annulus } = eclipticSegmentsToPolylines(ecliptic.points, rotationDeg, R, showBelow);
  const ascXY = altAzToXY(ascendant.azimuth, ascendant.altitude, rotationDeg, R, true);
  const asc = ascXY ? { x: cx + ascXY.x, y: cy + ascXY.y } : null;

  return (
    <g aria-hidden="true">
      {sky.map((pts, i) => (
        <polyline key={`e-sky-${i}`} points={offsetPoints(pts, cx, cy)} fill="none" stroke="var(--secondary)" strokeWidth={1.25} />
      ))}
      {annulus.map((pts, i) => (
        <polyline
          key={`e-ann-${i}`}
          points={offsetPoints(pts, cx, cy)}
          fill="none"
          stroke="var(--secondary)"
          strokeWidth={1}
          strokeDasharray="4 3"
          opacity={0.55}
        />
      ))}
      {ecliptic.boundaries.map((b) => {
        const p = altAzToXY(b.position.azimuth, b.position.altitude, rotationDeg, R, showBelow);
        if (!p) return null;
        const x = cx + p.x;
        const y = cy + p.y;
        return (
          <g key={b.sign} transform={`rotate(${-rotationDeg} ${x} ${y})`}>
            <text x={x} y={y} className="glyph fill-[var(--text-muted)] text-[11px]" textAnchor="middle">
              {signGlyph(b.sign)}
            </text>
          </g>
        );
      })}
      {asc ? (
        <g transform={`rotate(${-rotationDeg} ${asc.x} ${asc.y})`}>
          <circle cx={asc.x} cy={asc.y} r={6} fill="var(--accent)" opacity={0.35} />
          <text x={asc.x} y={asc.y - 10} textAnchor="middle" className="fill-[var(--accent)] text-[9px] uppercase tracking-wide">
            {t('skyAsc')}
          </text>
        </g>
      ) : null}
    </g>
  );
}

function offsetPoints(pts: string, cx: number, cy: number): string {
  return pts
    .split(' ')
    .map((pair) => {
      const [x, y] = pair.split(',').map(Number);
      if (x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)) return '';
      return `${cx + x},${cy + y}`;
    })
    .filter(Boolean)
    .join(' ');
}
