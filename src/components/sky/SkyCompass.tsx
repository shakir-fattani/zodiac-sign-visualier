import type { PointerEvent, WheelEvent } from 'react';
import { CompassBodies } from './compassBodies';
import { CompassEcliptic } from './compassEcliptic';
import { CompassRose, SKY_VIEW } from './compassRose';
import { skyInkStyle, twilightFill } from './skyTwilight';
import type { SkyFrame } from './useSkyFrame';
import type { ZodiacSystem } from '../../astro/sky';
import { formatAzimuth } from '../../lib/skyProjection';
import { t } from '../../i18n/strings';

interface SkyCompassProps {
  frame: SkyFrame;
  rotationDeg: number;
  showBelowHorizon: boolean;
  zodiac: ZodiacSystem;
  bindRotate: {
    onPointerDown: (e: PointerEvent) => void;
    onPointerMove: (e: PointerEvent) => void;
    onPointerUp: (e: PointerEvent) => void;
    onPointerCancel: (e: PointerEvent) => void;
    onWheel: (e: WheelEvent) => void;
  };
}

export function SkyCompass({ frame, rotationDeg, showBelowHorizon, zodiac, bindRotate }: SkyCompassProps) {
  const { cx, cy, R, size } = SKY_VIEW;
  const rows = tableRows(frame);

  return (
    <div className="w-full max-w-[560px]">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="mx-auto w-full max-h-[560px] touch-none"
        role="img"
        {...bindRotate}
      >
        <title>{t('skyCompassTitle')}</title>
        <desc>{t('skyCompassDesc')}</desc>
        <circle cx={cx} cy={cy} r={R * 1.18} fill={twilightFill(frame.twilight)} opacity={0.7} />
        <circle cx={cx} cy={cy} r={R} fill={twilightFill(frame.twilight)} />
        <g style={skyInkStyle(frame.twilight)}>
          <CompassRose cx={cx} cy={cy} R={R} rotationDeg={rotationDeg} />
          <CompassEcliptic cx={cx} cy={cy} R={R} rotationDeg={rotationDeg} showBelow={showBelowHorizon} ecliptic={frame.ecliptic} ascendant={frame.ascendantPosition} />
          <CompassBodies cx={cx} cy={cy} R={R} rotationDeg={rotationDeg} showBelow={showBelowHorizon} frame={frame} zodiac={zodiac} />
        </g>
      </svg>
      <p className="mt-2 text-center text-[length:var(--text-xs)] text-[var(--text-muted)]">{t('skyCompassCaption')}</p>
      <table className="sr-only">
        <caption>{t('skyObjectTable')}</caption>
        <thead>
          <tr>
            <th>{t('skyTableName')}</th>
            <th>{t('skyTableAz')}</th>
            <th>{t('skyTableAlt')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <td>{row.name}</td>
              <td>{row.az}</td>
              <td>{row.alt}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function tableRows(frame: SkyFrame): { name: string; az: string; alt: string }[] {
  const out: { name: string; az: string; alt: string }[] = [];
  for (const { id, position } of frame.planets) {
    out.push({ name: id, az: formatAzimuth(position.azimuth), alt: `${position.altitude.toFixed(1)}°` });
  }
  for (const { id, position } of frame.nodes) {
    out.push({ name: id, az: formatAzimuth(position.azimuth), alt: `${position.altitude.toFixed(1)}°` });
  }
  for (const { star, position } of frame.stars) {
    out.push({ name: star.name, az: formatAzimuth(position.azimuth), alt: `${position.altitude.toFixed(1)}°` });
  }
  return out;
}