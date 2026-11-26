import { SIGNS } from '../../../astro/angles';
import { longitudeToWheelAngle, pointsAttr, polarToCartesian, type ChartPoint } from '../../../lib/chartGeometry';
import { signGlyph } from '../../../lib/signs';
import { WHEEL } from './constants';

interface ZodiacBandProps {
  ascendant: number;
}

export function ZodiacBand({ ascendant }: ZodiacBandProps) {
  return (
    <g aria-hidden>
      <circle cx={WHEEL.cx} cy={WHEEL.cy} r={WHEEL.zodiacOuter} fill="var(--bg)" />
      {SIGNS.map((name, index) => (
        <polygon
          key={name}
          points={pointsAttr(signSector(ascendant, index))}
          fill={index % 2 === 0 ? 'var(--surface)' : 'var(--bg)'}
          stroke="var(--rule)"
          strokeWidth={0.6}
        />
      ))}
      <DegreeTicks ascendant={ascendant} />
      <SignGlyphs ascendant={ascendant} />
    </g>
  );
}

function signSector(ascendant: number, index: number): ChartPoint[] {
  const steps = 8;
  const outer: ChartPoint[] = [];
  const inner: ChartPoint[] = [];
  for (let step = 0; step <= steps; step += 1) {
    const longitude = index * 30 + (30 * step) / steps;
    const angle = longitudeToWheelAngle(longitude, ascendant);
    outer.push(polarToCartesian(WHEEL.cx, WHEEL.cy, WHEEL.zodiacOuter, angle));
    inner.push(polarToCartesian(WHEEL.cx, WHEEL.cy, WHEEL.zodiacInner, angle));
  }
  return [...outer, ...[...inner].reverse()];
}

function DegreeTicks({ ascendant }: ZodiacBandProps) {
  const ticks = Array.from({ length: 72 }, (_, index) => index * 5);
  return (
    <g>
      {ticks.map((longitude) => {
        const angle = longitudeToWheelAngle(longitude, ascendant);
        const major = longitude % 10 === 0;
        const outer = polarToCartesian(WHEEL.cx, WHEEL.cy, WHEEL.zodiacOuter, angle);
        const inner = polarToCartesian(WHEEL.cx, WHEEL.cy, WHEEL.zodiacOuter - (major ? 11 : 6), angle);
        return (
          <line
            key={longitude}
            x1={outer.x}
            y1={outer.y}
            x2={inner.x}
            y2={inner.y}
            stroke="var(--rule)"
            strokeWidth={major ? 1 : 0.6}
          />
        );
      })}
    </g>
  );
}

function SignGlyphs({ ascendant }: ZodiacBandProps) {
  const radius = (WHEEL.zodiacOuter + WHEEL.zodiacInner) / 2;
  return (
    <g>
      {SIGNS.map((name, index) => {
        const point = polarToCartesian(WHEEL.cx, WHEEL.cy, radius, longitudeToWheelAngle(index * 30 + 15, ascendant));
        return (
          <text
            key={name}
            className="glyph"
            x={point.x}
            y={point.y}
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--secondary)"
            fontSize={15}
          >
            {signGlyph(name)}
          </text>
        );
      })}
    </g>
  );
}
