import { t } from '../../../i18n/strings';
import { ANNULUS_OUTER_FACTOR } from '../../../lib/skyProjection';
import { cardinalPoints, RIM_FACTOR, rimTicksPath, spokesPath } from '../../../lib/compassScene';
import { DIR8_SHORT } from '../../../lib/skyWords';

/** Props for {@link CompassBackdrop}. */
export interface CompassBackdropProps {
  R: number;
  rotationDeg: number;
  zenith: string;
  horizon: string;
  sunGlow: { x: number; y: number; strength: number };
  showBelow: boolean;
  k: number;
}

/** Sky gradient, Sun glow, the sky clip and a soft blur. */
function BackdropDefs({ R, zenith, horizon }: { R: number; zenith: string; horizon: string }) {
  return (
    <defs>
      <radialGradient id="sky-grad" cx="0" cy="0" r={R} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={zenith} />
        <stop offset="1" stopColor={horizon} />
      </radialGradient>
      <radialGradient id="sun-glow">
        <stop offset="0" stopColor="#ffd79a" stopOpacity="0.75" />
        <stop offset="0.35" stopColor="#f7a86a" stopOpacity="0.28" />
        <stop offset="1" stopColor="#f7a86a" stopOpacity="0" />
      </radialGradient>
      <clipPath id="sky-clip">
        <circle r={R} />
      </clipPath>
      <filter id="soft-blur" x="-1" y="-1" width="3" height="3">
        <feGaussianBlur stdDeviation="4" />
      </filter>
    </defs>
  );
}

/** Rim, cardinal points, the "earth" band, the twilight sky disc with the Sun's glow, altitude rings and horizon. */
export function CompassBackdrop({ R, rotationDeg, zenith, horizon, sunGlow, showBelow, k }: CompassBackdropProps) {
  const band = R * ANNULUS_OUTER_FACTOR;
  const rim = R * RIM_FACTOR;
  const letterR = (band + rim) / 2;
  const fs = Math.min(k, 1.6);
  return (
    <g aria-hidden="true">
      <BackdropDefs R={R} zenith={zenith} horizon={horizon} />
      <circle r={rim} className="sky-rim" />
      <path d={rimTicksPath(R, rotationDeg)} className="sky-rim-ticks" />
      {showBelow ? (
        <>
          <circle r={band} className="sky-earth" />
          <text y={R + (band - R) * 0.62} fontSize={7.5 * fs} textAnchor="middle" className="sky-earth-label">
            {t('belowHorizonBand')}
          </text>
        </>
      ) : null}
      <circle r={R} fill="url(#sky-grad)" />
      <g clipPath="url(#sky-clip)">
        <circle cx={sunGlow.x} cy={sunGlow.y} r={R * 0.75} fill="url(#sun-glow)" opacity={sunGlow.strength} />
      </g>
      <g className="sky-grid">
        <circle r={(R * 60) / 90} />
        <circle r={(R * 30) / 90} />
        <path d={spokesPath(R, rotationDeg)} />
        <text x={3} y={(-R * 60) / 90 - 3} fontSize={8 * k} className="sky-alt-label">
          30°
        </text>
        <text x={3} y={(-R * 30) / 90 - 3} fontSize={8 * k} className="sky-alt-label">
          60°
        </text>
      </g>
      <circle r={R} className="sky-horizon" />
      {cardinalPoints(letterR, rotationDeg).map(({ dir, x, y, major }) => (
        <text key={dir} x={x} y={y} fontSize={(major ? 13 : 9) * fs} textAnchor="middle" dominantBaseline="central" className={major ? 'sky-cardinal' : 'sky-cardinal sky-cardinal--minor'}>
          {DIR8_SHORT[dir]}
        </text>
      ))}
      <path d={`M0,${(-rim + 2).toFixed(1)}l-7,-9h14z`} className="sky-facing" />
    </g>
  );
}
