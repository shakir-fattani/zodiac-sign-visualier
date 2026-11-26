import { DEFAULT_SKY_R, ANNULUS_OUTER_FACTOR } from '../../lib/skyProjection';
import { t } from '../../i18n/strings';

interface CompassRoseProps {
  cx: number;
  cy: number;
  R: number;
  rotationDeg: number;
}

export function CompassRose({ cx, cy, R, rotationDeg }: CompassRoseProps) {
  const annulusR = R * ANNULUS_OUTER_FACTOR;
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);
  const cardinals: { label: string; az: number }[] = [
    { label: t('skyNorth'), az: 0 },
    { label: t('skyEast'), az: 90 },
    { label: t('skySouth'), az: 180 },
    { label: t('skyWest'), az: 270 },
  ];

  return (
    <g className="compass-rose" transform={`rotate(${rotationDeg} ${cx} ${cy})`}>
      <circle cx={cx} cy={cy} r={annulusR} fill="none" stroke="var(--rule)" strokeWidth={0.5} strokeDasharray="3 4" opacity={0.5} />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="var(--rule)" strokeWidth={1} />
      {[30, 60].map((alt) => (
        <circle key={alt} cx={cx} cy={cy} r={(R * (90 - alt)) / 90} fill="none" stroke="var(--rule)" strokeWidth={0.5} opacity={0.6} />
      ))}
      {ticks.map((deg) => {
        const major = deg % 30 === 0;
        const inner = major ? R - 10 : R - 6;
        const rad = (deg * Math.PI) / 180;
        const x1 = cx - R * Math.sin(rad);
        const y1 = cy - R * Math.cos(rad);
        const x2 = cx - inner * Math.sin(rad);
        const y2 = cy - inner * Math.cos(rad);
        return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--rule)" strokeWidth={major ? 1 : 0.5} />;
      })}
      {cardinals.map(({ label, az }) => {
        const rad = (az * Math.PI) / 180;
        const tx = cx - (R + 16) * Math.sin(rad);
        const ty = cy - (R + 16) * Math.cos(rad);
        return (
          <g key={label} transform={`rotate(${-rotationDeg} ${tx} ${ty})`}>
            <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" className="fill-[var(--text)] text-[10px] uppercase tracking-widest">
              {label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

export const SKY_VIEW = { size: 520, R: DEFAULT_SKY_R, cx: 260, cy: 260 };