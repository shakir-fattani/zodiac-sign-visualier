import { useMemo, useState } from 'react';
import { signName } from '../../astro/angles';
import { altAzToXY, formatAzimuth, nudgeLabels, type LabelRect } from '../../lib/skyProjection';
import { planetGlyph, nodeGlyph } from '../../lib/planetGlyphs';
import { frameLongitude, type SkyFrame } from './useSkyFrame';
import type { ZodiacSystem } from '../../astro/sky';

interface CompassBodiesProps {
  cx: number;
  cy: number;
  R: number;
  rotationDeg: number;
  showBelow: boolean;
  frame: SkyFrame;
  zodiac: ZodiacSystem;
}

export function CompassBodies({ cx, cy, R, rotationDeg, showBelow, frame, zodiac }: CompassBodiesProps) {
  const [focusId, setFocusId] = useState<string | null>(null);

  const labels = useMemo(() => {
    const items: LabelRect[] = [];
    for (const { star, position } of frame.stars) {
      if (!star.bright) continue;
      const m = altAzToXY(position.azimuth, position.altitude, rotationDeg, R, showBelow);
      if (!m) continue;
      items.push({ id: star.id, x: cx + m.x, y: cy + m.y - 12, w: 48, h: 12 });
    }
    return nudgeLabels(items);
  }, [frame.stars, rotationDeg, R, showBelow, cx, cy]);

  const planetSign = (id: SkyFrame['bodyLongitudes'][number]['id']): string => signName(frameLongitude(frame, id, zodiac));

  return (
    <g>
      {frame.stars.map(({ star, position }) => {
        const m = altAzToXY(position.azimuth, position.altitude, rotationDeg, R, showBelow);
        if (!m) return null;
        const x = cx + m.x;
        const y = cy + m.y;
        const r = Math.max(1.2, 4 - star.mag * 0.35);
        const dim = m.belowHorizon ? 0.45 : 1;
        const labelPos = star.bright ? labels.get(star.id) : undefined;
        return (
          <g key={star.id} role="img" tabIndex={0} aria-label={starAria(star.name, position)} onFocus={() => setFocusId(star.id)} onBlur={() => setFocusId(null)}>
            <circle cx={x} cy={y} r={r} fill="var(--text)" opacity={dim} />
            {star.bright && labelPos ? (
              <text x={labelPos.x} y={labelPos.y} className="fill-[var(--text-muted)] text-[9px]" textAnchor="middle">
                {star.name}
              </text>
            ) : null}
            {star.yogataraOf !== undefined ? (
              <text x={x + 6} y={y - 4} className="fill-[var(--secondary)] text-[8px] tabular-nums">
                {star.yogataraOf + 1}
              </text>
            ) : null}
            {focusId === star.id ? <title>{starTooltip(star.name, position)}</title> : null}
          </g>
        );
      })}
      {frame.planets.map(({ id, position }) => {
        const m = altAzToXY(position.azimuth, position.altitude, rotationDeg, R, showBelow);
        if (!m) return null;
        const x = cx + m.x;
        const y = cy + m.y;
        const dim = m.belowHorizon ? 0.5 : 1;
        return (
          <g
            key={id}
            role="img"
            tabIndex={0}
            aria-label={planetAria(id, position, planetSign(id))}
            onFocus={() => setFocusId(id)}
            onBlur={() => setFocusId(null)}
          >
            {id === 'Moon' ? (
              <MoonMarker x={x} y={y} lit={frame.moonLit} dim={dim} />
            ) : (
              <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="glyph fill-[var(--text)] text-[16px]" opacity={dim}>
                {planetGlyph(id)}
              </text>
            )}
            {focusId === id ? <title>{planetTooltip(id, position, planetSign(id))}</title> : null}
          </g>
        );
      })}
      {frame.nodes.map(({ id, position }) => {
        const m = altAzToXY(position.azimuth, position.altitude, rotationDeg, R, showBelow);
        if (!m) return null;
        const x = cx + m.x;
        const y = cy + m.y;
        return (
          <g key={id} role="img" tabIndex={0} aria-label={id} onFocus={() => setFocusId(id)} onBlur={() => setFocusId(null)}>
            <text x={x} y={y} className="glyph fill-[var(--text)] text-[14px]" textAnchor="middle">
              {nodeGlyph(id)}
            </text>
            {focusId === id ? <title>{id}</title> : null}
          </g>
        );
      })}
    </g>
  );
}

function MoonMarker({ x, y, lit, dim }: { x: number; y: number; lit: number; dim: number }) {
  return (
    <g opacity={dim}>
      <circle cx={x} cy={y} r={8} fill="var(--bg)" stroke="var(--text)" strokeWidth={0.75} />
      <path d={moonSlice(x, y, lit)} fill="var(--text)" />
    </g>
  );
}

function moonSlice(cx: number, cy: number, lit: number): string {
  const r = 7;
  if (lit <= 0.02) return '';
  if (lit >= 0.98) return `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} Z`;
  const w = r * 2 * lit - r;
  return `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} L ${cx + w} ${cy + r} A ${r} ${r} 0 0 0 ${cx + w} ${cy - r} Z`;
}

function starAria(name: string, position: { azimuth: number; altitude: number }): string {
  return `${name}, ${formatAzimuth(position.azimuth)}, ${position.altitude.toFixed(1)}°`;
}

function starTooltip(name: string, position: { azimuth: number; altitude: number }): string {
  return `${name}\n${formatAzimuth(position.azimuth)}\n${position.altitude.toFixed(1)}°`;
}

function planetAria(id: string, position: { azimuth: number; altitude: number }, sign: string): string {
  return `${id}, ${sign}, ${formatAzimuth(position.azimuth)}`;
}

function planetTooltip(id: string, position: { azimuth: number; altitude: number }, sign: string): string {
  return `${id}\n${sign}\n${formatAzimuth(position.azimuth)}\n${position.altitude.toFixed(1)}°`;
}